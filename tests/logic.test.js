const assert = require('node:assert/strict');
const { test } = require('node:test');
const { isUrgent, totalsByDistrict, validateOutage } = require('../logic.js');

const water = { district: 'Sokuluk', type: 'Water', hours: 4, is_priority_site: false };

test('the four-hour cutoff is strict', () => {
  assert.equal(isUrgent(water), false);
  assert.equal(isUrgent({ ...water, hours: 4.01 }), true);
});

test('heating and affected hospitals or schools are urgent even at zero hours', () => {
  assert.equal(isUrgent({ ...water, type: 'Heating', hours: 0 }), true);
  assert.equal(isUrgent({ ...water, is_priority_site: true, hours: 0 }), true);
  assert.equal(isUrgent({ ...water, hours: 0 }), false);
});

test('the form rejects negative, missing, and non-finite durations', () => {
  for (const hours of [-1, '', ' ', null, Infinity, 'abc']) {
    assert.ok(validateOutage({ ...water, hours }).errors.hours);
  }
  assert.deepEqual(validateOutage({ ...water, hours: '0' }).outage, { ...water, hours: 0 });
  assert.equal(validateOutage({ ...water, hours: '2.5' }).outage.hours, 2.5);
});

test('the form requires a listed village and utility', () => {
  const { errors } = validateOutage({ ...water, district: 'Bishkek', type: '' });
  assert.deepEqual(Object.keys(errors), ['district', 'type']);
});

test('village totals sum all report types and put the worst villages first', () => {
  assert.deepEqual(totalsByDistrict([
    water,
    { ...water, district: 'Petrovka', hours: 3 },
    { ...water, district: 'Aleksandrovka', hours: 3 },
    { ...water, type: 'Electricity', hours: '2.5' },
  ]), [
    { district: 'Sokuluk', hours: 6.5 },
    { district: 'Aleksandrovka', hours: 3 },
    { district: 'Petrovka', hours: 3 },
  ]);
  assert.deepEqual(totalsByDistrict([]), []);
});
