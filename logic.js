const JaryqLogic = (() => {
  const districts = Object.freeze([
    'Aleksandrovka', 'Belovodskoye', 'Lebedinovka', 'Novopokrovka', 'Petrovka', 'Sokuluk',
  ]);
  const types = Object.freeze(['Electricity', 'Water', 'Heating']);

  function validateOutage({ district, type, hours, is_priority_site }) {
    const duration = String(hours ?? '').trim();
    const number = Number(duration);
    const errors = {};

    if (!districts.includes(district)) errors.district = 'Choose a village in Chui Region.';
    if (!types.includes(type)) errors.type = 'Choose a utility.';
    if (duration === '' || !Number.isFinite(number) || number < 0) {
      errors.hours = 'Enter zero or more hours.';
    }
    if (Object.keys(errors).length) return { errors };

    return { outage: { district, type, hours: number, is_priority_site: is_priority_site === true } };
  }

  function isUrgent({ type, hours, is_priority_site }) {
    return type === 'Heating' || hours > 4 || is_priority_site === true;
  }

  function totalsByDistrict(outages) {
    const totals = new Map();
    for (const { district, hours } of outages) {
      totals.set(district, (totals.get(district) ?? 0) + Number(hours));
    }
    return Array.from(totals, ([district, hours]) => ({ district, hours }))
      .sort((a, b) => b.hours - a.hours || a.district.localeCompare(b.district, 'en'));
  }

  return Object.freeze({ districts, types, validateOutage, isUrgent, totalsByDistrict });
})();

if (typeof module !== 'undefined') module.exports = JaryqLogic;
