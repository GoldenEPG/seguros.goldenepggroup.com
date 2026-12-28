// Gigi • guided conversation. Input stays in this page; only explicit actions open a form or link.
document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  const byId = id => document.getElementById(id);
  const panel = byId('gigiPanel'), body = byId('gigiBody'), launcher = byId('gigiLauncher');
  const input = byId('gigiInput'), send = byId('gigiSend'), closeButton = byId('gigiClose');
  if (!panel || !body || !launcher || !input || !send || !closeButton) return;
  const page = panel.dataset.gigiPage;
  const slug = (location.pathname || '').split('/').filter(Boolean)[0] || '';
  const liabilityPage = page === 'pc' && ['general-liability','liability-insurance'].includes(slug);
  const en = document.documentElement.lang.startsWith('en');
  const t = (es, english) => en ? english : es;
  const notice = byId('gigiMedicare');
  if (notice) notice.remove();
  const pc = ['pc','car','auto','local','business','gl','limits'].includes(page);
  const commercial = ['business','gl','limits'].includes(page);
  const calendar = 'https://calendly.com/myphinsurance/30min';
  const propertyLine = () => pc || topic === 'pcReferral';
  const number = () => propertyLine() ? '713-530-5543' : '713-637-9220';
  const canBook = () => !propertyLine();
  const quote = t('Solicitar cotización','Request a quote');
  const more = t('Seguir explorando','Keep exploring');
  const other = 'Otros seguros';
  let choices = [], options, opened = false, pending = null, topic = page, product = null;
  const normalize = x => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  body.setAttribute('role','log');
  body.setAttribute('aria-live','polite');
  body.setAttribute('aria-relevant','additions');
  body.setAttribute('tabindex','0');
  panel.setAttribute('aria-hidden','true');
  input.setAttribute('aria-label',t('Pregunta para Gigi','Ask Gigi'));
  function close(restore = true) {
    panel.classList.remove('show');
    panel.setAttribute('aria-hidden','true');
    launcher.setAttribute('aria-expanded','false');
    if (restore) launcher.focus({preventScroll:true});
  }
  function node(cls, text, parent = body, tag = 'div') {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    parent.appendChild(el);
    return el;
  }
  // Keep the two contact actions outside the scrolling conversation.
  const footer = panel.querySelector('.gigi-footer') || panel;
  footer.querySelectorAll('a[href*="calendly.com/"], .gigi-calendly-btn').forEach(el=>el.remove());
  const bar = node('gigi-contact-actions','',footer);
  bar.style.cssText = 'display:flex;gap:8px;margin-top:8px;align-items:stretch';
  const slot = node('',t('Programar una llamada','Schedule a call'),bar,'a');
  slot.title = t('En Calendly, elige «Phone call» para una llamada.','Select “Phone call” in Calendly.');
  slot.target = '_blank';
  slot.rel = 'noopener noreferrer';
  const phone = node('',t('Llamar ahora','Call now'),bar,'a');
  const common = 'display:flex;align-items:center;justify-content:center;text-align:center;min-width:0;min-height:44px;border-radius:14px;line-height:1.2;font-size:14px;font-weight:700;padding:6px 8px;box-sizing:border-box;text-decoration:none;';
  slot.style.cssText = common + 'flex:1.45;background:#ebc671;color:#102840;border:1px solid #bc9134';
  phone.style.cssText = common + 'flex:1;background:#092946;color:#fff;border:1px solid #d8ba75';
  function updateContact() {
    slot.style.display = canBook() ? 'flex' : 'none';
    if (canBook()) slot.href = calendar;
    else slot.removeAttribute('href');
    phone.href = 'tel:+1' + number().replace(/-/g,'');
    phone.setAttribute('aria-label', t('Llamar ahora al ','Call now at ') + number());
    phone.textContent = canBook() ? t('Llamar ahora','Call now') : t('Llamar ahora · ','Call now · ') + number();
  }
  function show(text, list, first) {
    updateContact();
    // Keep secondary questions available without showing a long menu.
    if (list.length > 4 && !list.some(([label])=>label==='Más opciones')) {
      const rest = list.slice(3);
      list = [...list.slice(0,3),[t('Más temas','More topics'),()=>show(t('¿Qué quieres revisar?','What would you like to review?'),rest)]];
    }
    if (options) options.remove();
    const msg = node('gigi-msg bot',text);
    choices = list;
    options = node('gigi-options','');
    list.forEach(([label, action]) => {
      const button = node('gigi-option',label,options,'button');
      button.type = 'button';
      button.addEventListener('click', () => {
        if (button.isConnected) turn(label, action);
      });
    });
    const target = first || msg;
    requestAnimationFrame(() => {
      if (choices !== list) return;
      body.scrollTop += target.getBoundingClientRect().top - body.getBoundingClientRect().top - 10;
    });
  }
  function turn(text, action) {
    const fromInput = document.activeElement === input;
    node('gigi-msg user',text);
    pending = null;
    action();
    if (!fromInput && panel.classList.contains('show')) body.focus({preventScroll:true});
  }
  const back = () => [more, start];
  const book = () => [quote, request];
  const link = (label, url) => [label, () => { window.location.href = url; }];
  function contact() {
    show(canBook()
      ? t('Elige un horario para que te llamemos o llama al ', 'Choose a time for us to call you, or call ') + number() + '.'
      : t('Para hablar con un agente, llama al ', 'To speak with an agent, call ') + number() + '.', [back()]);
  }
  function schedule() {
    if (!canBook()) return contact();
    show(t('Pulsa «Programar una llamada», elige un horario y selecciona «Phone call» en Calendly.', 'Select “Schedule a call”, choose a time and select “Phone call” in Calendly.'),[back()]);
  }
  // A form or a page section temporarily takes focus. Resume only when the visitor reopens Gigi.
  let resumeChat = null;
  function returnFromForm() {
    const actions = page === 'pc' && product
      ? [['Cambiar cobertura',()=>group(topic)],['Cambiar categoría',categories]]
      : [];
    show(t('Abrir el formulario no envía tus datos. ¿Quieres continuar con la solicitud o revisar otra opción?',
           'Opening the form does not submit your information. Would you like to continue your request or review another option?'),
      [...actions,[t('Volver al formulario','Return to form'),request],back()]);
    pending = request;
  }
  function jump(id, isForm = false) {
    const dest = byId(id);
    if (!dest) return contact();
    resumeChat = isForm ? returnFromForm : () => show(
      t('¿Te quedó alguna duda sobre esta sección?', 'Any questions about this section?'), [book(),back()]);
    close(false);
    const focus = dest.querySelector('input:not([type="hidden"]):not([name="website"]):not([disabled])') || dest;
    if (focus === dest) dest.setAttribute('tabindex','-1');
    focus.focus({preventScroll:true});
    dest.scrollIntoView({block:'center'});
  }
  function section(id) {
    return [t('Ver detalles en la página','View details on this page'),()=>jump(id)];
  }
  function explain(text,id) {
    show(text,[...(id && byId(id) ? [section(id)] : []),back()]);
  }
  const productMatch = {
    term:/temporal|term life/i, permanent:/permanente|entera|whole life/i, iul:/\biul\b|indexad/i,
    final:/gastos finales|funeral|final expense/i, family:/proteger familia/i, loan:/hipoteca/i, years:/20 o 30/i,
    premium:/^plan premium$/i, elite:/^plan elite$/i, compare:/comparar plan/i,
    liability:/^liability car/i, damage:/full coverage/i, uninsured:/uninsured/i
  };
  const destinations = {life:'/aseguranza-de-vida/',health:'/health-insurance/',dental:'/dental-insurance/',vision:'/vision-insurance/',medicare:'/#gigi-medicare'};
  function request() {
    if (topic === 'home') return topics();
    if (topic === 'pcReferral') return pcLink();
    if (page === 'pc') {
      if (product) return confirmProduct(product);
      if (topic==='personal' || topic==='commercial') return group(topic);
      return categories();
    }
    const target = byId('heroLeadForm') ? 'heroLeadForm' : byId('cotizacion') ? 'cotizacion' : 'quote';
    const field = byId('heroType');
    const types = {life:/vida|life/i,health:/ACA|obamacare|marketplace|medico/i,dental:/dental/i,vision:/visi[oó]n|premium|elite/i,medicare:/medicare/i};
    const items = field ? Array.from(field.options).filter(o=>o.value) : [];
    const valid = types[topic] && items.filter(o=>types[topic].test(o.textContent));
    if (destinations[topic] && topic !== page && !(topic === 'life' && ['lifeGuide','term','final','permanent','iul','benefits'].includes(page)) && (!valid || !valid.length)) {
      return show('La solicitud para esa cobertura está en otra página. ¿Quieres abrirla?', [link('Ir a la página correspondiente',destinations[topic]),back()]);
    }
    const pattern = productMatch[product] || (['loans','review'].includes(product) && page !== 'iul' ? productMatch.iul : null);
    const matches = pattern ? items.filter(o=>pattern.test(o.textContent.trim())) : [];
    const match = matches.length === 1 ? matches[0] : null;
    const pick = match || (valid && valid.length === 1 ? valid[0] : null);
    const keep = field && field.value && (pick ? field.value !== pick.value : valid && !valid.some(o=>o.value===field.value));
    const note = keep ? t('El formulario ya tiene otra selección. Revísala antes de enviar. ', 'The form has a different selection. Please review it before submitting. ') : '';
    pending = () => {
      if (pick && !field.value) field.value = pick.value;
      jump(target, true);
    };
    show(note + t('Revisa el tipo de cobertura y completa el formulario de la página. Un agente puede necesitar más información para cotizar. ¿Quieres abrirlo?', 'Review the coverage and complete the request on this page. An agent may need more details to quote. Ready to continue?'),[[t('Continuar en la página','Continue on this page'),pending],back()]);
  }

  // Personal and commercial quote selectors use the existing form and its option values.
  const groups = {
    personal:[['Auto','Auto'],['Casa','Homeowners'],['Inquilinos','Renters'],['Condominio','Condo'],['Casa móvil','Mobile Home'],['Inundación','Flood'],['Mascotas','Pet'],['Bote','Boat']],
    commercial:[['Responsabilidad general','General Liability'],['Auto comercial','Commercial Auto'],['Póliza para negocios (BOP)','BOP'],['Compensación laboral','Workers Comp'],['Propiedad comercial','Commercial Property'],['Riesgos cibernéticos','Commercial Cyber'],['Umbrella','Umbrella'],['Fianza','Bond'],['Responsabilidad profesional','Professional Liability'],['Exceso de responsabilidad','Excess Liability']]
  };
  function liabilityMenu(){
    topic = 'commercial';
    product = null;
    const focus = slug === 'general-liability';
    const main = focus ? '¿Qué necesitas revisar de General Liability para tu negocio?' : '¿Qué tipo de responsabilidad civil necesitas revisar?';
    const actions = [
      ['¿Qué cubre General Liability?',()=>liabilityInfo('coverage')],
      ['Necesito un certificado (COI)',()=>liabilityInfo('coi')],
      ['Requisitos de un contrato',()=>liabilityInfo('contract')],
      ['Comparar General Liability y BOP',()=>liabilityInfo('bop')],
      ['Cotizar General Liability',glQuote]
    ];
    if (!focus) actions.unshift(['Responsabilidad profesional',()=>liabilityInfo('professional')]);
    show(main,[...actions,['Otros seguros comerciales',()=>group('commercial')],['Seguro Personal',()=>group('personal')]]);
  }
  function glQuote(){ confirmProduct(['commercial',...groups.commercial[0]]); }
  function liabilityInfo(key){
    topic = 'commercial';
    product = null;
    const answers = {
      coverage:'General Liability puede cubrir ciertas reclamaciones de terceros por lesiones o daños a sus bienes. Revisa las operaciones cubiertas, los límites y las exclusiones de la póliza.',
      coi:'El certificado de seguro (COI) resume la cobertura vigente. No amplía la póliza. ¿Ya tienes seguro o necesitas cotizar una póliza para cumplir un contrato?',
      contract:'Localiza en tu contrato los límites solicitados y los requisitos de asegurado adicional. Un agente puede compararlos con la póliza y sus endosos. No envíes el contrato por el chat.',
      existing:'Pide a tu agente que revise el nombre del titular del certificado y los requisitos del contrato. Evita compartir documentos o números de póliza en este chat.',
      bop:'General Liability se enfoca en responsabilidad frente a terceros. Una BOP puede combinarla con protección de bienes del negocio. Revisa qué bienes se incluyen y los deducibles.',
      professional:'Si tu cliente exige cobertura por errores u omisiones en servicios profesionales, conviene revisar ese requisito por separado. ¿Quieres consultar responsabilidad profesional?'
    };
    const actions = [];
    if(key==='coi') actions.push(['Ya tengo póliza',()=>liabilityInfo('existing')]);
    if(key==='bop') actions.push(['Cotizar BOP',()=>confirmProduct(['commercial',...groups.commercial[2]])]);
    if(key==='professional') actions.push(['Cotizar responsabilidad profesional',()=>confirmProduct(['commercial',...groups.commercial[8]])]);
    if(!['existing','professional'].includes(key)) actions.push(['Cotizar General Liability',glQuote]);
    if(!['coi','existing'].includes(key)) actions.push(['Necesito un certificado (COI)',()=>liabilityInfo('coi')]);
    show(answers[key],[...actions,back()]);
  }
  function categories() {
    topic = 'pc';
    product = null;
    show('¿Buscas un seguro para ti o para tu negocio?', [['Seguro Comercial',()=>group('commercial')],['Seguro Personal',()=>group('personal')]]);
  }
  function group(key, offset = 0) {
    topic = key;
    product = null;
    const list = groups[key].slice(offset,offset+4).map(([label,value])=>[label,()=>confirmProduct([key,label,value])]);
    if (offset+4 < groups[key].length) list.push(['Más opciones',()=>group(key,offset+4)]);
    if (offset) list.push(['Opciones anteriores',()=>group(key,offset-4)]);
    show(key === 'commercial' ? '¿Qué cobertura necesitas para tu negocio?' : '¿Qué quieres proteger con tu seguro personal?', [...list,['Cambiar categoría',categories]]);
  }
  function confirmProduct(selection) {
    topic = selection[0];
    product = selection;
    const [key,label,value] = selection;
    pending = () => {
      const btn = document.querySelector('[data-select-category="'+key+'"]');
      if (!btn) return contact();
      close(false);
      resumeChat = returnFromForm;
      btn.click();
      const field = byId('popupCoverageType');
      if (field && Array.from(field.options).some(o=>o.value === value)) field.value = value;
    };
    show('Elegiste '+label+'. ¿Quieres continuar al formulario con esta opción o cambiar de cobertura?', [['Continuar al formulario',pending],['Cambiar cobertura',()=>group(key)],['Cambiar categoría',categories]]);
  }

  function topics() {
    topic = 'home'; product = null;
    show('¿Qué tipo de seguro te interesa?', [['Seguro de Vida',life],['ACA (Obamacare)',health],['Medicare',medicare],['Dental y visión',dentalVision],['Auto, casa y comercial',pcLink]]);
  }
  function pcLink() {
    topic = 'pcReferral'; product = null;
    show('Para auto, casa o negocio, llama al 713-530-5543.',[link('Ver seguros personales y comerciales','/aseguranza/'),back()]);
  }
  function life() {
    topic = 'life'; product = null;
    const options = [
      ['Protección',protection],['Planificación a largo plazo',planning],['Ambos',compareLife],
      ['Gastos finales',()=>detail('final')],['Comparar costo',price],[other,topics]
    ];
    const focus = {
      final:['¿Qué quieres revisar sobre gastos finales?', [['Mi familia',()=>detail('family')],['Mi funeral',()=>detail('final')],['Funeral o cremación',()=>detail('funeral')]]],
      iul:['¿Qué te interesa del seguro de vida indexado (IUL)?',[['Potencial de acumulación',()=>detail('iul')],['Revisar mi póliza IUL',()=>detail('review')],['Préstamos y retiros',()=>detail('loans')]]],
      term:['¿Qué quieres proteger con un seguro temporal?',familyOptions()],
      permanent:['¿Qué te gustaría revisar sobre el seguro permanente?', [['Vida entera',()=>detail('permanent')],['Seguro IUL',()=>detail('iul')],['Comparar con temporal',compareLife]]],
      benefits:['¿Qué quieres conocer sobre el seguro de vida?',[['Beneficios en vida',()=>detail('benefits')],['Protección familiar',protection],['Comparar opciones',compareLife]]]
    }[page];
    if (focus) return show(focus[0],[...focus[1],['Comparar costo',price],book(),[other,topics]]);
    if (page === 'life' || page === 'home' || page === 'health') return show('¿Buscas protección para tu familia, planificación a largo plazo o ambas?',options);
    const local = {
      'best-life-insurance':['¿Qué quieres comparar para elegir un seguro de vida en Texas?', ['Comparar tipos de póliza',compareLife]],
      'comparador-seguros-de-vida':['¿Empezamos por la duración de la cobertura o por el costo?', ['Temporal o permanente',compareLife]],
      'life-insurance-companies-near-me':['¿Qué quieres comparar entre compañías de seguros de vida en Houston?', ['Cómo comparar compañías',()=>explain('Pide propuestas para el mismo monto y plazo. Compara la prima, las garantías, las exclusiones y las opciones de renovación de cada compañía.')]],
      'life-insurance-near-me':['¿Buscas un agente de vida en Houston o quieres revisar tus opciones primero?', ['Comparar tipos de seguro',compareLife]],
      'life-insurance-quote':['¿Quieres solicitar una cotización de vida o comparar opciones primero?', book()],
      'life-insurance-quotes-online':['¿Quieres iniciar tu solicitud de vida en línea o ver qué información necesitas?', ['Qué necesito para cotizar',()=>explain('Para empezar, elige la cobertura y completa el formulario de la página. El agente puede pedir más datos para preparar la cotización. Evita escribir información médica en el chat.')]],
      'polizas-de-seguro-de-vida':['¿Quieres comparar pólizas de vida o revisar la que ya tienes?', ['Revisar mi póliza',()=>explain('Revisa el beneficio, la duración, la prima y las condiciones de renovación. Ten tu póliza a mano para hablar con un agente, sin compartirla en el chat.')]],
      'seguros-de-vida':['¿Qué necesidad de tu familia quieres proteger?', ['Mi familia o mi hipoteca',protection]],
      'texas-life-insurance':['¿Qué cobertura de vida quieres comparar en Texas?', ['Temporal o permanente',compareLife]]
    }[slug];
    if (local) return show(local[0],[local[1],['Seguro temporal',()=>detail('term')],['Seguro permanente',()=>detail('permanent')],['Seguro IUL',()=>detail('iul')],...options.slice(3)]);
    show('¿Qué opción de seguro de vida te gustaría revisar?', [['Seguro temporal',()=>detail('term')],['Seguro permanente',()=>detail('permanent')],['Seguro IUL',()=>detail('iul')],...options.slice(3)]);
  }
  function familyOptions() {
    return [['Mi familia',()=>detail('family')],['Mi hipoteca',()=>detail('loan')],['20 o 30 años',()=>detail('years')]];
  }
  function protection() {
    topic = 'life';
    show('Podemos empezar por el tiempo que tu familia dependería de tus ingresos. ¿Qué quieres proteger?', [...familyOptions(),book(),back()]);
  }
  function planning() {
    topic = 'life';
    show('Para una necesidad de largo plazo conviene revisar las primas, los cargos y qué valores están garantizados. ¿Qué quieres comparar?', [['Vida entera',()=>detail('permanent')],['Seguro IUL',()=>detail('iul')],['Temporal o permanente',compareLife],book(),back()]);
  }
  function compareLife() {
    topic = 'life'; product = null;
    show('La cobertura temporal tiene un plazo definido. La permanente puede mantenerse mientras se cumplan las condiciones de la póliza. ¿Qué prefieres revisar?', [['Seguro temporal',()=>detail('term')],['Vida entera',()=>detail('permanent')],['Seguro IUL',()=>detail('iul')],['Comparar costo',price],book(),back()]);
  }
  const answers = {
    term:'Para elegir el plazo, considera cuándo terminarán tus principales obligaciones familiares. Revisa también las condiciones de renovación y conversión.',
    permanent:'En vida entera, compara la prima, el beneficio por fallecimiento y los valores garantizados en el contrato.',
    family:'Considera los años de ingresos que tu familia necesitaría reemplazar, las deudas pendientes y la cobertura que ya tienes.',
    loan:'Compara el saldo y los años que faltan de tu hipoteca con el monto y la duración de la cobertura.',
    years:'Si la obligación dura 25 años, un plazo de 20 podría dejar cinco años sin protección. Compara el costo de ambos plazos con el mismo monto asegurado.',
    final:'Para gastos finales, revisa el monto de cobertura y si el beneficio es inmediato o gradual. Depende de la póliza.',
    funeral:'Compara el presupuesto de cremación o entierro y los gastos adicionales. Una póliza de vida y un contrato funerario tienen condiciones distintas.',
    iul:'En un IUL, la acreditación de intereses puede depender de un índice y de límites contractuales. La acumulación no está garantizada y los cargos reducen el valor.',
    review:'Pide una ilustración actualizada y compara los cargos, las primas previstas y la duración proyectada de la cobertura. No envíes tu póliza por el chat.',
    loans:'Los retiros y préstamos pueden reducir el valor y el beneficio de la póliza. Pide una ilustración con y sin retiros.',
    benefits:'Algunas pólizas permiten anticipar una parte del beneficio bajo ciertas condiciones. Revisa los requisitos y cuánto quedaría para tus beneficiarios.',
    drugs:'Confirma que el médico y la ubicación estén en la red del plan. Revisa también la lista de medicamentos cubiertos y los requisitos de autorización. No escribas datos médicos aquí.',
    lost:'La pérdida de cobertura puede dar acceso a un período especial según la causa y la fecha. Un agente puede revisar los plazos y la documentación contigo.',
    coverage:'Compara el deducible, los copagos, el máximo de bolsillo y la red de proveedores además de la prima mensual.',
    subsidy:'La ayuda para la prima depende, entre otros factores, del ingreso estimado y del tamaño del hogar. Un agente puede ayudarte a revisar los requisitos.',
    turning:'Si pronto cumples 65 años, conviene revisar tus fechas de inscripción y si tienes cobertura por empleo antes de decidir.',
    existing:'Para revisar tu plan actual, compara la red, los medicamentos cubiertos, los costos y los períodos en que puedes hacer cambios.',
    basic:'Puedes empezar por conocer las diferencias entre Medicare Original y Medicare Advantage, y revisar por separado la cobertura de medicamentos.',
    dentist:'Verifica que tu dentista participe en la red del plan y revisa el máximo anual, el deducible y las condiciones para tratamientos mayores.',
    waiting:'Los períodos de espera pueden variar por plan y procedimiento. Antes de elegir, confirma la fecha efectiva y las condiciones del servicio que necesitas.',
    premium:'En Plan Premium, revisa la frecuencia de los exámenes y los límites para lentes y armazones. Puedes consultar el detalle en la página.',
    elite:'En Plan Elite, revisa la red y las condiciones para lentes de contacto o armazones. Puedes ver los beneficios en la página.',
    compare:'Compara Premium y Elite para el mismo código postal. Revisa los copagos, la frecuencia de uso y los límites de cada beneficio.',
    liability:'La responsabilidad civil de auto puede cubrir daños a terceros por los que seas responsable. Para daños a tu propio vehículo revisa otras coberturas.',
    damage:'Para tu auto, compara colisión y cobertura amplia, sus deducibles y las exclusiones de cada opción.',
    uninsured:'La cobertura para conductores sin seguro o con seguro insuficiente puede ayudar si el responsable no tiene suficiente cobertura. Revisa límites y deducibles.'
  };
  function detail(key) {
    product = key;
    const id = {premium:'plan-premium',elite:'plan-elite',compare:'comparison',term:'vida-temporal',permanent:'vida-entera',iul:'vida-iul',final:'gastos-finales',liability:'coberturas'}[key];
    explain(answers[key],id);
  }
  function price() {
    const answer = en ? (commercial ? 'The business activity, revenue, limits and claims history can affect pricing. Compare quotes using the same limits.' : 'Vehicle, drivers, location, limits and deductibles can affect the premium. Compare the same coverage across quotes.') :
      ({life:'La prima depende del monto, el plazo, la edad y la evaluación de la aseguradora. Un agente puede comparar opciones contigo.',health:'Compara la prima mensual después de cualquier ayuda aplicable y lo que pagarías al usar el plan. El costo depende de tu situación y de la zona.',medicare:'Revisa primas, deducibles, copagos y medicamentos. Los costos dependen del plan y del área.',dental:'Compara la prima con el deducible, el máximo anual y la parte que pagarías por cada procedimiento.',vision:'El precio depende de la zona y el plan. Compara también copagos y límites para lentes y armazones.',commercial:'El giro, las ventas y los límites solicitados influyen en la prima comercial.'}[topic] || (page==='pc' ? 'La prima depende del riesgo, los límites y el deducible. Podemos revisar una solicitud según la cobertura que necesites.' : 'El vehículo, los conductores, la ubicación, las coberturas y el deducible pueden cambiar la prima.'));
    const label = page === 'pc' && Array.isArray(product) ? product[1] : topic === 'life' && {term:'Seguro temporal',permanent:'Seguro permanente',iul:'Seguro IUL',final:'Gastos finales'}[product];
    explain(label ? label + '. ' + answer : answer,commercial?'quote-factors':en?'pricing':'precio');
  }
  function health() {
    topic = 'health'; product = null;
    const intro = {
      'obamacare-health-insurance':'¿Quieres comprobar la red médica de un plan de Obamacare o comparar costos?',
      'obamacare-insurance':'¿Qué te interesa revisar de Obamacare en Houston?',
      'obamacare-texas':'Las opciones de Obamacare pueden variar por condado y código postal. ¿Qué quieres revisar en Texas?',
      'seguro-medico-houston':'¿Quieres revisar médicos en Houston, costos o inscripción?',
      'seguro-medico-texas':'¿Qué necesitas comparar de los planes del Mercado en Texas?',
      'seguro-medico':'¿Buscas un plan individual o familiar? Elige qué te gustaría revisar.',
      'seguros-de-salud':'¿Empezamos por la red de médicos o por el costo de tu seguro de salud?',
      'seguros-medicos':'¿Qué necesitas comparar para el seguro médico de tu familia?',
      'what-is-obamacare':'Obamacare es un nombre común para la Ley de Cuidado de Salud a Bajo Precio (ACA). ¿Qué te gustaría saber sobre los planes del Mercado?'
    }[slug] || '¿Qué te gustaría revisar de un plan médico del Mercado (ACA u Obamacare)?';
    show(intro, [['Necesito menor costo',price],['Ayuda para la prima',()=>detail('subsidy')],['Busco mejor cobertura',()=>detail('coverage')],['Doctores y medicamentos',()=>detail('drugs')],['Perdí mi cobertura',()=>detail('lost')],['Medicare',medicare],book(),[other,topics]]);
  }
  function medicare() {
    if (!notice) return show('Para consultar Medicare, abre la sección con el aviso y las opciones de orientación.',[link('Abrir sección de Medicare','/#gigi-medicare'),back()]);
    const first = topic !== 'medicare' || !notice.isConnected || !notice.open;
    topic = 'medicare'; product = null;
    if (first) {
      notice.open = true;
      body.appendChild(notice);
    }
    show('¿Qué te gustaría revisar de Medicare? No compartas tu número ni datos médicos.', [['Ya tengo Medicare',()=>detail('existing')],['Cumplo 65 pronto',()=>detail('turning')],['Solo estoy explorando',()=>detail('basic')],['Doctores y medicamentos',()=>detail('drugs')],['Comparar costos',price],back()],first ? notice : null);
  }
  function dentalVision() {
    show('¿Qué cobertura te interesa revisar?', [['Dental',dental],['Visión',vision],['Ambas',()=>show('Podemos revisar cada cobertura por separado. ¿Por cuál quieres empezar?', [['Dental',dental],['Visión',vision],back()])],back()]);
  }
  function dental() {
    topic = 'dental'; product = null;
    show('¿Qué necesitas saber del seguro dental?', [['Red y beneficios',()=>detail('dentist')],['Períodos de espera',()=>detail('waiting')],['Comparar costo',price],book(),[other,topics]]);
  }
  function vision() {
    topic = 'vision'; product = null;
    show('¿Qué plan de visión te gustaría revisar?', [['Plan Premium',()=>detail('premium')],['Plan Elite',()=>detail('elite')],['Comparar ambos planes',()=>detail('compare')],book(),[other,topics]]);
  }

  function guide() {
    const items = commercial ? [
      ['What does liability cover?', 'General liability can cover certain third-party injury and property damage claims. Compare the limits and exclusions in the actual policy.',page==='limits'?'coverage-basics':'coverage'],
      ['Certificate of Insurance (COI)','A certificate summarizes existing coverage. It does not add coverage. Compare contract requirements with the policy and endorsements.','coi'],
      ['Contractor requirements','Review the required limits and endorsements in your contract before requesting a certificate.',page==='limits'?'contracts':'who-needs-it'],
      ['Limits and exclusions','Check the per-occurrence limit and aggregate separately. Review excluded activities before relying on coverage.',page==='limits'?'exclusions':'coverage'],
      ['How do limits work?','A per-occurrence limit applies to one covered occurrence. An aggregate can cap payments across covered claims during a policy period.','limits'],
      ['Quote checklist','Prepare a description of operations, payroll, revenue and any contract requirements for your agent.','quote-checklist'],
      ['More coverage details','Compare exclusions, deductibles and any endorsements your contract requires.','cgl-details']
    ] : [
      ['Compare auto coverages','Liability can cover injuries or damage to others. Collision and comprehensive cover different types of damage to your own car.','coverage'],
      ['Texas 30/60/25 limits','These figures describe separate bodily injury limits per person and per accident, then property damage per accident. Review the examples on this page.','texas-liability'],
      ['Liability only','Liability alone generally does not pay for damage to your own car. Check lender requirements if you finance or lease.','coverage'],
      ['Areas you serve','Our office is in Houston. Coverage availability depends on your ZIP code and insurer.','areas']
    ];
    items.push(['Visit the Houston office','Our office is at 6666 Harwin Dr., Suite 157, Houston, TX 77036. Call before your visit to confirm availability.','office'],['Asesoría en Español','Puedes consultar la sección en español o hablar con un agente al 713-530-5543.','asesoria-en-espanol']);
    return items.filter(a=>byId(a[2])).map(([label,text,id])=>[label,()=>explain(text,id)]);
  }
  function car() {
    topic = 'car';
    const list = [['Responsabilidad civil de auto',()=>detail('liability')],['Daños a mi auto',()=>detail('damage')],['Conductores sin seguro',()=>detail('uninsured')],['¿Qué afecta el precio?',price]];
    if (byId('limites-texas')) list.push(['Límites 30/60/25 de Texas',()=>explain('Los tres importes corresponden a lesiones por persona, lesiones por accidente y daños materiales por accidente. Puedes ver el ejemplo en la guía.','limites-texas')],['Ver la oficina en Houston',()=>explain('Estamos en 6666 Harwin Dr., Suite 157, Houston, TX 77036. Llama para confirmar disponibilidad.','oficina')]);
    show('¿Qué quieres revisar de tu seguro de auto?', [...list,book()]);
  }
  function start() {
    topic = page; product = null;
    if (en) return show(commercial?'What would you like to know about liability insurance?':'What would you like to review about car insurance?', [...guide(),['What affects price?',price],book()]);
    if (liabilityPage) return liabilityMenu();
    if (page === 'pc') return categories();
    if (page === 'car') return car();
    if (page === 'home' || slug === 'seguros-usa') return topics();
    if (page === 'health') return health();
    if (page === 'vision') return vision();
    if (page === 'dental') return dental();
    life();
  }
  function question(q) {
    if (en) {
      let prefix;
      if (commercial) {
        if (/proof of insurance|certificate|\bcoi\b/.test(q)) prefix = 'Certificate';
        else if (/paperwork|documents|need for a quote/.test(q)) prefix = 'Quote checklist';
        else if (/aggregate|per occurrence/.test(q)) prefix = 'How do';
      } else if (/liability only|liability pay|my own (car|vehicle)/.test(q)) prefix = 'Liability only';
      else if (/collision|comprehensive/.test(q)) prefix = 'Compare';
      if (prefix) return guide().find(([label])=>label.startsWith(prefix))?.[1];
      return;
    }
    if (page==='car') {
      if (/sin (seguro|aseguranza)|no tiene seguro/.test(q)) return ()=>detail('uninsured');
      if (/terceros|otro carro/.test(q)) return ()=>detail('liability');
      if (/choc|accidente|reparar mi/.test(q)) return ()=>detail('damage');
    }
    if (pc) return;
    const answer = (area,key)=>()=>{ topic = area; detail(key); };
    if (/cumpl(ir|ire|iendo|o) (los )?65|proximo a los 65/.test(q)) return topic==='medicare' ? answer('medicare','turning') : medicare;
    if (/temporal/.test(q) && /permanente|entera/.test(q)) return compareLife;
    if (/cremacion|entierro|sepelio/.test(q)) return answer('life','funeral');
    if (/usar(lo)? en vida|beneficios en vida/.test(q)) return answer('life','benefits');
    if (/\biul\b|indexado/.test(q) || (topic==='life' && (page==='iul' || ['iul','review','loans'].includes(product)))) {
      if (/retir|prestamo|sacar dinero/.test(q)) return answer('life','loans');
      if (/garantiz|crecimiento|rendimiento/.test(q)) return answer('life','iul');
      if (/revis|ya tengo/.test(q)) return answer('life','review');
    }
    const dentalItem = /implant/.test(q) ? 'implante' : /limpieza/.test(q) ? 'limpieza' : /ortodoncia|brackets/.test(q) ? 'ortodoncia' : '';
    if (dentalItem) return ()=>{
      topic='dental';product=null;
      explain('Para '+(dentalItem==='implante'?'un ':'una ')+dentalItem+', revisa si tu plan incluye el procedimiento, cuánto te corresponde pagar y si hay período de espera.');
    };
    if (topic==='dental' && /primer dia|de inmediato|desde hoy|cuando (puedo|lo puedo) usar/.test(q)) return answer('dental','waiting');
    if (/armazon|lentes de contacto|anteojos/.test(q)) return ()=>{
      topic='vision';
      if (!['premium','elite'].includes(product)) product=null;
      explain('Revisa el monto y la frecuencia para armazones y lentes de contacto. Confirma si debes elegir entre ambos.');
    };
    const health = topic==='health' || /obamacare|seguro medico|salud|\baca\b/.test(q);
    if (health && /sin seguro|me quede sin|se termino mi cobertura|perdi mi trabajo/.test(q) && !/auto|carro/.test(q)) return answer('health','lost');
    if (health && /ayuda (con|para)|califico para (un )?subsidio/.test(q)) return answer('health','subsidy');
    if ((health || topic==='medicare') && /deducible|copago/.test(q)) return answer(topic==='medicare'?'medicare':'health','coverage');
    if (/\bmi medic[oa]\b|doctor(a)?\b|medicinas|farmacia|recetas|especialista/.test(q) && !/dental|dentista/.test(q))
      return answer(topic==='medicare'?'medicare':'health','drugs');
  }
  function interpret(raw) {
    const q = normalize(raw);
    const exact = choices.find(([label])=>normalize(label)===q);
    if (exact) return exact[1];
    if (/^(si|yes|ok|dale|continuar|continue|de acuerdo|sure)$/.test(q)) {
      if (pending) return pending;
      if (page === 'pc' && choices.some(([label])=>label==='Necesito una póliza')) return ()=>liabilityInfo('existing');
      if (page === 'pc' && choices.some(([label])=>label==='Ya tengo póliza')) return () => show('¿Ya tienes una póliza vigente?', [['Ya tengo póliza',()=>liabilityInfo('existing')],['Necesito una póliza',glQuote],back()]);
      return contact;
    }
    if (page === 'pc' && q==='no' && choices.some(([label])=>label==='Necesito una póliza')) return glQuote;
    if (/^(no|no gracias|no thanks|volver|menu|inicio|back|mas|otra opcion|seguir explorando|keep exploring|hola|hi|hello|gracias|thanks|start over)$/.test(q)) return start;
    if (/\b(medicare|medigap|part d|parte d|cumplo 65)\b/.test(q) && !en && (topic!=='medicare' || !notice || !notice.open)) return medicare;
    const wantsTime = /agend|\bcita\b|schedule|appointment|programar (una )?llamada|que me llamen|call me back|reservar (una )?llamada/.test(q);
    const wantsAgent = /agente|asesor|telefono|llamar|persona real|experto|agent\b|phone|\bcall\b|human/.test(q);
    if (!pc && (wantsTime || wantsAgent) && /\b(auto|carro|hogar|casa|negocio|comercial)\b/.test(q)) return pcLink;
    if (wantsTime && !/doctor|dentista|cita medica|con (mi |el )?medico/.test(q)) return schedule;
    if (wantsAgent) return contact;
    if (/oficina|direccion|ubicacion|donde estan|where are you located|your address/.test(q)) return ()=>explain(t('Nuestra oficina está en ','Our office is at ')+'6666 Harwin Dr., Suite 157, Houston, TX 77036.');
    if (/que necesito para (una )?cotiza|que (datos|informacion) (necesito|necesitan)/.test(q) && !en)
      return ()=>explain('Ten a mano el tipo de seguro y tu código postal. Un agente te indicará qué más se necesita. No escribas datos personales aquí.');
    const reply = question(q);
    if (reply) return reply;
    const asksPrice = /precio|cuesta|cuanto (vale|pago|pagaria|sale|es)|^cuanto$|costo|cost\b|price|premium cost|how much|tarifa/.test(q);
    const asksQuote = /cotiz|presupuesto|quote|solicitud|formulario|apply/.test(q);
    // Route a named product before generic quote and cost keywords.
    if (!pc && !en && (asksPrice || asksQuote)) {
      if (/\b(auto|carro|casa|negocio|comercial|general liability)\b/.test(q)) return pcLink;
      const next = asksPrice ? price : request;
      if (/medicare|medigap/.test(q)) return topic === 'medicare' ? next : medicare;
      const named = [
        [/\biul\b|indexad/,'life','iul'], [/temporal|term life/,'life','term'],
        [/entera|permanente|whole life/,'life','permanent'], [/gastos finales|final expense/,'life','final'],
        [/\bvida\b|life insurance/,'life'], [/obamacare|marketplace|\baca\b|salud|seguro medico/,'health'],
        [/dental|dentista/,'dental'], [/vision|lentes/,'vision']
      ].filter(([pattern])=>pattern.test(q));
      if (new Set(named.map(item=>item[1])).size > 1) return topics;
      if (named.filter(item=>item[2]).length > 1) return compareLife;
      if (named.length && named[0][1] === 'vision' && /premium|elite/.test(q)) named[0][2] = q.includes('elite') ? 'elite' : 'premium';
      if (named.length) return ()=>{
        const [,target,key] = named[0];
        product = key || (topic === target ? product : null);
        topic = target;
        next();
      };
    }
    if (topic==='vision') {
      if (/compar|ambos|diferencia/.test(q) && !/vida|dental|medico/.test(q)) return ()=>detail('compare');
      if (/premium|elite/.test(q)) return ()=>detail(q.includes('elite')?'elite':'premium');
    }
    if (topic==='dental' && /espera|waiting/.test(q)) return ()=>detail('waiting');
    if (topic==='dental' && /denti|\bred\b|beneficio/.test(q)) return ()=>detail('dentist');
    if (topic==='life' && /acumulaci/.test(q)) return ()=>detail('iul');
    if (topic==='life' && /20|30/.test(q) && /ano|plazo/.test(q)) return ()=>detail('years');
    if (page === 'pc') {
      if (/^(ya tengo|ya tengo seguro|tengo poliza|tengo seguro)$/.test(q) && choices.some(([label])=>label==='Ya tengo póliza')) return ()=>liabilityInfo('existing');
      const pcSelection = (key,pair) => () => {
        topic = key;
        product = [key,...pair];
        if (asksPrice) return price();
        confirmProduct(product);
      };
      if (/prueba de seguro|comprobante de seguro|proof of insurance/.test(q)) return ()=>liabilityInfo('coi');
      if (/casa movil|mobile home/.test(q)) return pcSelection('personal',groups.personal[4]);
      if (/\b(perro|perrito|gato|mascota)\b/.test(q)) return pcSelection('personal',groups.personal[6]);
      if (/accidentes? de trabajo|workers compensation/.test(q)) return pcSelection('commercial',groups.commercial[3]);
      if (/auto comercial|commercial auto|carro comercial|vehiculo comercial|camioneta de trabajo/.test(q)) return pcSelection('commercial',groups.commercial[1]);
      if ((asksQuote || asksPrice) && /responsabilidad profesional|professional liability/.test(q)) return pcSelection('commercial',groups.commercial[8]);
      if (/\bcoi\b|certificado|certificate/.test(q)) return ()=>liabilityInfo('coi');
      if (/contrato|asegurado adicional|additional insured/.test(q)) return ()=>liabilityInfo('contract');
      if (/profesional|professional/.test(q)) return ()=>liabilityInfo('professional');
      if (/\bbop\b/.test(q) && /compar|diferencia|cubre|que es/.test(q)) return ()=>liabilityInfo('bop');
      if (/general liability|responsabilidad general|\bcgl\b/.test(q) || (liabilityPage && /que cubre|cubre el seguro/.test(q))) {
        if (asksQuote || asksPrice) return pcSelection('commercial',groups.commercial[0]);
        return ()=>liabilityInfo('coverage');
      }
      const key = /comercial|commercial|negocio|business/.test(q) ? 'commercial' : /personal/.test(q) ? 'personal' : null;
      const order = key ? [key] : topic==='commercial' ? ['commercial','personal'] : ['personal','commercial'];
      const query = q.replace(/coche|carro|automovil/g,'auto').replace(/hogar|vivienda/g,'casa').replace(/renta\b/,'renters');
      for (const k of order) {
        const found = groups[k].find(pair=>pair.some(label=>(' '+query+' ').includes(' '+normalize(label)+' ')) || (pair[1]==='BOP' && /\bbop\b/.test(query)));
        if (found) return pcSelection(k,found);
      }
      if (key) return ()=>group(key);
    }
    if (asksPrice) return topic==='home' ? topics : topic==='pcReferral' ? pcLink : price;
    if (asksQuote) return page==='home' && topic==='home' ? topics : request;
    if (en) {
      const match = [
        [/coi|certificat/,'Certificate'],[/spanish|espanol/,'Asesoría'],[/office|address|houston/,'Visit'],[/area|zip/,'Areas'],[/contract/,'Contractor'],[/exclu/,'Limits'],[/limit/ ,commercial?'How do':'Texas'],[/liability only/,'Liability only'],[/cover|insurance|liability/,commercial?'What does':'Compare']
      ].find(([re])=>re.test(q));
      const found = match && guide().find(([label])=>label.startsWith(match[1]));
      if (found) return found[1];
    } else if (page === 'car') {
      if (/sin seguro|uninsured/.test(q)) return ()=>detail('uninsured');
      if (/responsabilidad|liability/.test(q)) return ()=>detail('liability');
      if (/dano|colision|full coverage/.test(q)) return ()=>detail('damage');
    } else if (!pc) {
      if (topic==='medicare') {
        if (/\b65\b/.test(q)) return ()=>detail('turning');
        if (/ya tengo|mi plan/.test(q)) return ()=>detail('existing');
      }
      if (/medicare/.test(q)) return medicare;
      if (/dental|dentista/.test(q)) return dental;
      if (/vision|lentes/.test(q)) return vision;
      if ((topic==='health' || /\baca\b|obamacare|seguro medico|salud/.test(q)) && /perdi|sin cobertura|subsidio|ayuda economica|medicamento|doctores|medicos|doctor\b/.test(q)) {
        return ()=>{topic='health';detail(/perdi|sin cobertura/.test(q)?'lost':/subsidio|ayuda economica/.test(q)?'subsidy':'drugs');};
      }
      if (/obamacare|marketplace|\baca\b|salud|seguro medico|health insurance/.test(q)) return health;
      if (/medicamento|doctores|medicos|doctor\b/.test(q) && topic==='medicare') return ()=>detail('drugs');

      if (/auto|carro|casa|negocio|comercial/.test(q)) return pcLink;
      if (/temporal|permanente|entera|iul|funeral|gastos finales|hipoteca|beneficios en vida/.test(q)) {
        const key = /iul/.test(q)?'iul':/funeral|finales/.test(q)?'final':/hipoteca/.test(q)?'loan':/beneficios/.test(q)?'benefits':/temporal/.test(q)?'term':'permanent';
        return ()=>{topic='life';detail(key);};
      }
      if (/familia|proteccion/.test(q) && topic==='life') return protection;
      if (/vida|life insurance/.test(q)) return life;
      if (/comparar/.test(q) && topic==='life') return compareLife;
    }
    return () => show(t('Para revisar tu caso, habla con un agente. Evita compartir datos personales aquí.', 'An agent can help with your question. Please leave personal details out of the chat.'),[back()]);
  }
  function submit() {
    const text = input.value.trim();
    if (!text) return;
    const action = interpret(text);
    input.value = '';
    turn(text,action);
  }
  function blocked() {
    return document.querySelector('#quoteModal.active, #leadOverlay.show, dialog[open]');
  }
  function open(auto = false) {
    if (blocked()) return;
    panel.classList.add('show');
    panel.setAttribute('aria-hidden','false');
    launcher.setAttribute('aria-expanded','true');
    if (!opened) {
      opened = true;
      if (location.hash === '#gigi-medicare' && notice) medicare();
      else start();
    }
    if (resumeChat) {
      const resume = resumeChat;
      resumeChat = null;
      resume();
    }
    if (!auto) body.focus({preventScroll:true});
  }
  launcher.addEventListener('click',()=>open());
  closeButton.addEventListener('click',()=>close());
  send.addEventListener('click',e=>{e.preventDefault(); submit();});
  input.addEventListener('keydown',e=>{
    if (e.key === 'Enter' && !e.isComposing) {e.preventDefault(); submit();}
  });
  panel.addEventListener('keydown',e=>{if (e.key === 'Escape') close();});
  setTimeout(()=>launcher.classList.add('show'),2000);
  const modal = byId('quoteModal');
  if (modal) new MutationObserver(()=>{
    if (modal.classList.contains('active') && panel.classList.contains('show')) close(false);
  }).observe(modal,{attributes:true,attributeFilter:['class']});
  if (location.hash === '#gigi-medicare' && notice) {
    launcher.classList.add('show');
    open();
  } else if (page === 'home' || page === 'life') {
    setTimeout(()=>{
      if (!opened && !document.hidden && document.activeElement === document.body && !document.querySelector('form:focus-within')) open(true);
    },25000);
  }
});
