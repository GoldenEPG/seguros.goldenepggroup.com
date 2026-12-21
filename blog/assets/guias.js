(() => {
 const get = id => document.getElementById(id);
 const input = get('buscar');
 const buttons = Array.from(document.querySelectorAll('[data-topic]'));
 const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const cards = Array.from(document.querySelectorAll('[data-cat]'), node => ({
   node, words: normalize([node.dataset.cat,node.dataset.terms,node.textContent].join(' '))
 }));
 let topic = 'Todas';
 function update() {
   const terms = normalize(input.value).trim().split(/\s+/);
   let count = 0;
   for (const {node,words} of cards) {
     node.hidden = (topic !== 'Todas' && topic !== node.dataset.cat && !(topic === 'Negocios' && node.dataset.terms.includes('auto comercial'))) || !terms.every(s=>words.includes(s));
     if (!node.hidden) count++;
   }
   get('empty').hidden = count !== 0;
   get('count').textContent = count + (count === 1 ? ' guía' : ' guías');
   buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.topic===topic)));
 }
 buttons.forEach(b=>b.addEventListener('click',()=>{topic=b.dataset.topic;update()}));
 input.addEventListener('input',update);
 get('clear').addEventListener('click',()=>{input.value='';topic='Todas';update();input.focus()});
 get('filters').hidden=false;
 update();
})();
