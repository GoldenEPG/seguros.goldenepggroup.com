/** Network-free tests for privacy UI behavior using a minimal simulated DOM. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const root = path.join(__dirname, "..");
const script = fs.readFileSync(path.join(root, "assets/epg-consent-pilot.js"), "utf8");
const key = "golden_epg_analytics_preference_v1";
class Node {
  constructor(tag) {
    this.tagName = tag; this.children = []; this.attributes = {}; this.listeners = {};
    this.className = ""; this.hidden = false;
    this.classList = { add: c => { this.className += " " + c; }, remove: c => { this.className = this.className.replace(c, ""); } };
  }
  appendChild(node) { this.children.push(node); node.parentElement = this; }
  setAttribute(k,v) { this.attributes[k] = String(v); }
  getAttribute(k) { return this.attributes[k]; }
  removeAttribute(k) { delete this.attributes[k]; }
  addEventListener(k,v) { this.listeners[k] = v; }
  click() { this.listeners.click(); }
  focus() {}
  remove() { this.parentElement.children = this.parentElement.children.filter(c=>c!==this); }
}
function run({stored=null, blocked=false, failRead=false, failWrite=false, url="https://seguros.goldenepggroup.com/"}={}) {
  let reloads=0, grants=0, denies=0;
  const body = new Node("body"), wrap = new Node("div"), map = new Node("iframe");
  map.setAttribute("data-epg-map-src","https://www.google.com/maps?q=office");
  body.appendChild(wrap); wrap.appendChild(map);
  function all(node) { return [node,...node.children.flatMap(all)]; }
  function find(cls) { return all(body).find(n=>n.className.split(/\s+/).includes(cls)); }
  function buttons() { return all(body).filter(n=>n.className==="epg-privacy-choice"); }
  const d = {body, createElement: t=>new Node(t), getElementById: id=>all(body).find(n=>n.id===id), querySelectorAll: ()=>[map]};
  const listeners={};
  const u=new URL(url);
  const w={location:{protocol:u.protocol, hostname:u.hostname, pathname:u.pathname, reload(){reloads++;}},
    localStorage:{getItem(){if(failRead)throw Error("blocked");return stored;}, setItem(k,v){if(failWrite)throw Error("blocked");assert.equal(k,key);stored=v;}},
    GoldenEPGPilotAnalytics:{setConsent(v){if(v){grants++;return !blocked;}denies++;return false;}},
    addEventListener(type,callback){listeners[type]=callback;}
  };
  vm.runInNewContext(script,{window:w,document:d,Date});
  return {body,map,find,buttons, get stored(){return stored;},get grants(){return grants;},get denies(){return denies;},get reloads(){return reloads;},
    external(value){stored=value;listeners.storage({key});}};
}
function pref(analytics,lang="es",at=Date.now()){return JSON.stringify({version:1,analytics,lang,at});}
let n=0;
function test(name,fn){fn(); console.log("PASS "+(++n)+" "+name);}
test("Absent choice: no opt-in, visible notice, inert map",()=>{const h=run();assert.equal(h.grants,0);assert.equal(h.find("epg-privacy-panel").hidden,false);assert.equal(h.map.src,undefined);});
test("Reject saves preference without activating analytics",()=>{const h=run();h.buttons()[1].click();assert.equal(h.grants,0);assert.equal(JSON.parse(h.stored).analytics,false);assert.equal(h.find("epg-privacy-panel").hidden,true);});
test("Valid opt-in restores and activates once; valid rejection does not",()=>{const h=run({stored:pref(true,"en")});assert.equal(h.grants,1);assert.equal(h.find("epg-privacy-opener").textContent,"Privacy");assert.equal(h.find("epg-privacy-panel").hidden,true);assert.equal(run({stored:pref(false)}).grants,0);});
test("Bilingual opt-in persists and revocation reloads",()=>{const h=run();const language=h.find("epg-privacy-links").children[1];language.click();assert.equal(h.buttons()[0].textContent,"Allow analytics");h.buttons()[0].click();assert.equal(h.grants,1);assert.equal(JSON.parse(h.stored).lang,"en");h.find("epg-privacy-opener").click();h.buttons()[1].click();assert.equal(JSON.parse(h.stored).analytics,false);assert.equal(h.reloads,1);});
test("Expired, malformed, future, storage-blocked preferences fail closed",()=>{for(const value of [pref(true,"es",Date.now()-181*86400000),'{',pref(true,"es",Date.now()+86400000),JSON.stringify({version:1,analytics:"true",lang:"es",at:Date.now()})]){let h=run({stored:value});assert.equal(h.grants,0);assert.equal(h.find("epg-privacy-panel").hidden,false);}assert.equal(run({stored:pref(true),failRead:true}).grants,0);});
test("Protected URL or browser choice reports inactive",()=>{const h=run({stored:pref(true),blocked:true});assert.match(h.find("epg-privacy-status").textContent,/no está activa/);});
test("Failed storage after revocation stops analytics without reloading",()=>{const h=run({stored:pref(true),failWrite:true});h.find("epg-privacy-opener").click();h.buttons()[1].click();assert.equal(h.reloads,0);assert.equal(h.denies,1);assert.match(h.find("epg-privacy-status").textContent,/solo en esta página/);});
test("Other-tab revocation reloads and clears active analytics",()=>{const h=run({stored:pref(true)});h.external(pref(false));assert.equal(h.reloads,1);assert.equal(h.denies,1);});
test("Map opt-in is independent of analytics",()=>{const h=run();h.find("epg-map-button").click();assert.equal(h.map.src,"https://www.google.com/maps?q=office");assert.equal(h.map.getAttribute("data-epg-map-src"),undefined);assert.equal(h.grants,0);});
test("Only approved HTTPS pilot paths render interface",()=>{assert.equal(run({url:"https://seguros.goldenepggroup.com/other/"}).find("epg-privacy-panel"),undefined);assert.equal(run({url:"http://seguros.goldenepggroup.com/"}).find("epg-privacy-panel"),undefined);assert(run({url:"https://seguros.goldenepggroup.com/general-liability/"}).find("epg-privacy-panel"));});
test("Both HTML pages: consent assets loaded, Meta script/pixel inert, map has no source",()=>{for(const name of ["index.html","general-liability/index.html"]){const html=fs.readFileSync(path.join(root,name),"utf8");assert.match(html,/<script src="\/assets\/epg-consent-pilot\.js" defer><\/script>/);assert.match(html,/<script type="text\/plain" data-epg-disabled="meta-pixel">[\s\S]*?fbq\('init'/);assert.match(html,/<template data-epg-disabled="meta-noscript">[\s\S]*?facebook\.com\/tr[\s\S]*?<\/template>/);assert.match(html,/\/\* Pilot: advertising event disabled pending privacy review\. if\s*\(\s*window\.fbq\s*\)\s*fbq\('track',\s*'Lead'\); \*\//);assert.match(html,/<iframe\b[^>]*data-epg-map-src="https:\/\/www\.google\.com\/maps\?/);assert.doesNotMatch(html,/<iframe\b[^>]*\ssrc="https:\/\/www\.google\.com\/maps\?/);}});
console.log("PASS "+n+"/"+n+" consent test groups; simulated DOM, no external network.");
