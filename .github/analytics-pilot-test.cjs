const vm = require('node:vm');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.resolve(__dirname,'../assets/epg-analytics-pilot.js'),'utf8');
const cases=[];
function check(name,fn){fn();cases.push(name)}
function load(opts={}) {
 const loc=new URL(opts.url||'https://seguros.goldenepggroup.com/');
 const loaded=[], listeners={};
 const d={
   referrer:opts.referrer||'',
   getElementById:id=>id==='coverage-choice'?{}:null,
   querySelector:()=>opts.duplicate?{}:null,
   createElement:name=>({name}),
   head:{appendChild:item=>loaded.push(item)},
   addEventListener:(type,callback)=>{listeners[type]=callback}
 };
 const w={location:loc,navigator:{globalPrivacyControl:opts.gpc,doNotTrack:opts.dnt}};
 vm.runInNewContext(source,{window:w,document:d,URL,Date});
 return {w,d,loaded,api:w.GoldenEPGPilotAnalytics,click:(href,trusted=true,prevented=false)=>listeners.click({isTrusted:trusted,defaultPrevented:prevented,target:{closest:()=>({getAttribute:()=>href})}})};
}
const events=x=>(x.w.dataLayer||[]).filter(x=>x.event).map(x=>x.event);
check('No dataLayer, tag load or events before explicit consent',()=>{const x=load();assert.equal(x.loaded.length,0);assert.equal(x.w.dataLayer,undefined);assert.equal(x.api.recordLead(),false);assert.equal(x.api.recordPhoneClick(),false);x.click('tel:7136379220');assert.equal(x.loaded.length,0);assert.equal(x.api.setConsent(false),false);});
check('Grant loads GTM exactly once and initializes analytics-only consent',()=>{const x=load();assert.equal(x.api.setConsent(true),true);assert.equal(x.loaded.length,1);assert.equal(x.loaded[0].src,'https://www.googletagmanager.com/gtm.js?id=GTM-MSNJ78XQ');assert.equal(x.w.dataLayer[0][0],'consent');assert.equal(x.w.dataLayer[0][2].analytics_storage,'granted');assert.equal(x.w.dataLayer[0][2].ad_storage,'denied');assert.equal(x.w.dataLayer[0][2].ad_user_data,'denied');assert.equal(x.w.dataLayer[0][2].ad_personalization,'denied');assert.equal(x.api.setConsent(true),true);assert.equal(x.loaded.length,1);});
check('Lead and genuine phone clicks push event names only; external/synthetic links ignored',()=>{const x=load({url:'https://seguros.goldenepggroup.com/general-liability/'});x.api.setConsent(true);x.api.recordLead();x.api.recordLead();x.click('tel:+1-713-530-5543');x.click('tel:7136379220');x.api.recordPhoneClick();x.click('tel:9999999999');x.click('https://example.com');x.click('tel:7136379220',false);x.click('tel:7136379220',true,true);assert.equal(JSON.stringify(events(x)),JSON.stringify(['gtm.js','hubspot_form_submit','hubspot_form_submit','phone_click','phone_click','phone_click']));for(const e of x.w.dataLayer.filter(e=>['hubspot_form_submit','phone_click'].includes(e.event)))assert.equal(Object.keys(e).join(','),'event');});
check('Revocation prevents future events and requires a fresh page',()=>{const x=load();x.api.setConsent(true);x.api.recordLead();x.api.setConsent(false);assert.equal(x.w['ga-disable-G-3MTJFL8LXY'],true);assert.equal(x.api.recordLead(),false);assert.equal(x.api.recordPhoneClick(),false);assert.equal(x.api.setConsent(true),false);assert.equal(x.loaded.length,1);});
check('Only two approved paths on official secure hostname',()=>{for(const url of ['https://goldenepggroup.com/','https://seguros.goldenepggroup.com/seguros-de-vida/','http://seguros.goldenepggroup.com/'])assert.equal(load({url}).api,undefined);});
check('PII-risk URLs, arbitrary queries, referrer queries, and unknown fragments blocked',()=>{for(const url of ['https://seguros.goldenepggroup.com/?email=a%40example.com','https://seguros.goldenepggroup.com/?utm_campaign=example','https://seguros.goldenepggroup.com/#unknown']){const x=load({url});assert.equal(x.api.setConsent(true),false);assert.equal(x.loaded.length,0);}assert.equal(load({referrer:'https://example.com/?email=someone'}).api.setConsent(true),false);});
check('Known section anchor and numeric Tag Assistant debugging allowed',()=>{assert.equal(load({url:'https://seguros.goldenepggroup.com/?gtm_debug=1798299578707'}).api.setConsent(true),true);assert.equal(load({url:'https://seguros.goldenepggroup.com/#coverage-choice'}).api.setConsent(true),true);});
check('GPC, DNT and duplicate GTM are respected',()=>{for(const opts of [{gpc:true},{dnt:'1'},{duplicate:true}]){const x=load(opts);assert.equal(x.api.setConsent(true),false);assert.equal(x.loaded.length,0);}});
console.log(cases.map((name,i)=>'PASS '+(i+1)+' '+name).join('\n'));console.log('PASS '+cases.length+'/'+cases.length+' test groups; all requests simulated, no external transmissions.');