(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const fields = ['monthly','years','debt','other','savings','existing'].map(byId);
  const dollars = value => '$' + value.toLocaleString('en-US');
  function compute() {
    const invalid = fields.find(field => !field.validity.valid || !Number.isSafeInteger(field.valueAsNumber));
    if (invalid) {
      byId('total').textContent = '—';
      byId('detail').textContent = invalid.id === 'years' ? 'Indica de 0 a 100 años completos.' : 'Revisa los importes. Usa números enteros entre 0 y ' + dollars(Number(invalid.max)) + '.';
      return;
    }
    const [monthly,years,debt,other,savings,existing] = fields.map(field => field.valueAsNumber);
    const needs = monthly * 12 * years + debt + other;
    const resources = savings + existing;
    byId('total').textContent = dollars(Math.max(0, needs - resources));
    byId('detail').textContent = 'Necesidades de ' + dollars(needs) + ' y recursos de ' + dollars(resources) + '.' + (needs <= resources ? ' Con estos datos, los recursos cubren la cantidad calculada.' : '');
  }
  fields.forEach(field => field.addEventListener('input', compute));
  byId('reset').addEventListener('click', () => {
    fields.forEach(field => {field.value = field.defaultValue});
    compute();
  });
  compute();
  byId('estimador').hidden = false;
})();
