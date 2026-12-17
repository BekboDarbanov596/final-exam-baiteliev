const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createOutageStore } = require('../outages-api.js');

const config = { supabaseUrl: 'https://example.supabase.co', publishableKey: 'sb_publishable_test' };
const outage = { district: 'Sokuluk', type: 'Water', hours: 4, is_priority_site: false };

test('reads a second REST page using the last row as a cursor', async (t) => {
  const first = Array.from({ length: 500 }, (_, index) => ({
    id: String(500 - index),
    created_at: '2026-12-17T00:00:00+00:00',
  }));
  const last = { id: '0', created_at: first[0].created_at };
  const fetch = t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(url.pathname, '/rest/v1/outages');
    assert.equal(url.searchParams.get('order'), 'created_at.desc,id.desc');
    if (!url.searchParams.has('or')) return Response.json(first);
    assert.match(url.searchParams.get('or'), /created_at\.lt\..*and\(created_at\.eq\..*,id\.lt\.1\)/);
    return Response.json([last]);
  });
  assert.deepEqual(await createOutageStore(config).list(), [...first, last]);
  assert.equal(fetch.mock.callCount(), 2);
});

test('sending the same form again after a failed POST reuses its report ID', async (t) => {
  const ids = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.searchParams.get('on_conflict'), 'id');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.apikey, config.publishableKey);
    assert.match(options.headers.Prefer, /ignore-duplicates/);
    const { id, ...stored } = JSON.parse(options.body);
    assert.deepEqual(stored, outage);
    ids.push(id);
    return ids.length === 1
      ? new Response(null, { status: 503 })
      : new Response(null, { status: 201 });
  });
  const store = createOutageStore(config);
  await assert.rejects(store.save(outage), /503/);
  await store.save(outage);
  await store.save(outage);
  assert.equal(ids[0], ids[1]);
  assert.notEqual(ids[1], ids[2]);
});
