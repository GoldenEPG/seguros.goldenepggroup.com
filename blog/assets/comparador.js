(() => {
  const fields = Array.from(document.querySelectorAll('.calc input'));
  const money = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD'});
  const show = () => {
    const amounts = fields.map(el => el.validity.valid && el.value !== '' ? Math.round(el.valueAsNumber*100) : NaN);
    const costs = [0,2].map(i => amounts[i]*12 + amounts[i+1]);
    costs.forEach((v,i) => document.getElementById('total'+i).textContent = Number.isFinite(v) ? money.format(v/100) : '—');
    const change = costs[0]-costs[1];
    document.getElementById('summary').textContent = !Number.isFinite(change) ? 'Escribe cuatro importes de 0 a 99,999,999 con un máximo de dos decimales.' :
    change === 0 ? 'Los dos planes tienen el mismo costo anual estimado.' :
    'Con estos datos, gastarías '+money.format(Math.abs(change)/100)+' menos al año con el plan '+(change < 0 ? 'A' : 'B')+'.';
  };
  fields.forEach(el => el.addEventListener('input',show));
  document.getElementById('reset').addEventListener('click', () => {fields.forEach(el => el.value = el.defaultValue); show()});
  show();
})();
