(() => {
  const get = id => document.getElementById(id);
  const fields = ['repair','lower','higher'].map(get);
  const money = cents => (cents / 100).toLocaleString('en-US', {style:'currency',currency:'USD'});
  const update = () => {
    const invalid = fields.find(f => !f.validity.valid || !Number.isFinite(f.valueAsNumber));
    const rows = ['pocketA','pocketB','payA','payB'];
    if (invalid) {
      rows.forEach(id => get(id).textContent = '—');
      get('difference').textContent = 'Completa los tres importes con valores de 0 a 999999 y hasta dos decimales.';
      return;
    }
    const [damage,a,b] = fields.map(f => Math.round(f.valueAsNumber * 100));
    const x = Math.min(damage,a), y = Math.min(damage,b);
    [x,y,damage-x,damage-y].forEach((v,i) => get(rows[i]).textContent = money(v));
    get('difference').textContent = x === y ? 'En este ejemplo pagarías lo mismo con ambas opciones.' :
      'En esta reparación pagarías ' + money(Math.abs(x-y)) + ' menos con la opción ' + (x < y ? 'A.' : 'B.');
  };
  fields.forEach(f => f.addEventListener('input', update));
  get('resetAuto').addEventListener('click', () => {fields.forEach(f => f.value=f.defaultValue);update()});
  update();
  get('simulator').hidden=false;
})();
