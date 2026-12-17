'use strict';

function createOutageStore({ supabaseUrl, publishableKey }) {
  if (!supabaseUrl && !publishableKey) {
    const key = 'jaryqoff-reports-v1';
    const list = () => {
      const stored = JSON.parse(localStorage.getItem(key) ?? '[]');
      if (!Array.isArray(stored)) throw new Error('Invalid local reports');
      return stored;
    };
    return {
      isLocal: true,
      async list() {
        return list();
      },
      async save(outage) {
        const report = { ...outage, created_at: new Date().toISOString() };
        localStorage.setItem(key, JSON.stringify([report, ...list()]));
      },
    };
  }

  const columns = 'id,district,type,hours,is_priority_site,created_at';
  const batchSize = 500;
  let pending;

  async function request(params, options = {}) {
    if (!supabaseUrl.startsWith('https://') || !publishableKey.startsWith('sb_publishable_')) {
      throw new Error('A Supabase project URL and publishable key are required');
    }
    const url = new URL('/rest/v1/outages', supabaseUrl);
    url.search = new URLSearchParams(params);
    const response = await fetch(url, {
      ...options,
      headers: { apikey: publishableKey, ...options.headers },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error(`Outage API returned ${response.status}`);
    return response;
  }

  return {
    isLocal: false,
    async list() {
      const rows = [];
      const params = { select: columns, order: 'created_at.desc,id.desc', limit: batchSize };
      let page;
      do {
        const response = await request(params);
        page = await response.json();
        rows.push(...page);
        const last = page.at(-1);
        if (last) {
          params.or = `(created_at.lt.${last.created_at},and(created_at.eq.${last.created_at},id.lt.${last.id}))`;
        }
      } while (page.length === batchSize);
      return rows;
    },
    async save(outage) {
      const payload = JSON.stringify(outage);
      if (pending?.payload !== payload) pending = { payload, id: crypto.randomUUID() };
      await request({ on_conflict: 'id' }, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Prefer: 'resolution=ignore-duplicates,return=minimal',
        },
        body: JSON.stringify({ ...outage, id: pending.id }),
      });
      pending = undefined;
    },
  };
}

if (typeof module !== 'undefined') module.exports = { createOutageStore };
