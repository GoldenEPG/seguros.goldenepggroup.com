/**
 * Golden EPG Group – bilingual, first-party analytics preference (pilot).
 * No tracking is started until an explicit choice or a valid saved opt-in.
 */
(function (w, d) {
  "use strict";
  var path = w.location.pathname.replace(/\/+$/, "") || "/";
  if (w.location.protocol !== "https:" || w.location.hostname !== "seguros.goldenepggroup.com" ||
      (path !== "/" && path !== "/general-liability") || d.getElementById("epg-privacy-notice")) return;
  var KEY = "golden_epg_analytics_preference_v1";
  var MAX_AGE = 180 * 24 * 60 * 60 * 1000;
  var policy = "https://goldenepggroup.com/privacy-policy";
  var lang = "es", choice = null, active = false, maps = [];
  var api = w.GoldenEPGPilotAnalytics;
  var copy = {
    es: {
      title: "Tu privacidad importa",
      description: "Puedes permitir Google Analytics para medir visitas y solicitudes. La analítica es opcional; el píxel publicitario está desactivado en estas páginas. Los mapas externos se cargan solo si los abres.",
      accept: "Permitir analítica", reject: "Rechazar analítica",
      privacy: "Privacidad", policy: "Política de privacidad",
      language: "English", langLabel: "Read in English",
      allowed: "Preferencia: analítica permitida.", rejected: "Preferencia: analítica rechazada.",
      blocked: "Preferencia guardada. La analítica no está activa en esta página.",
      close: "Cerrar preferencias",
      mapText: "El mapa se conecta a Google Maps solo si lo solicitas.",
      mapButton: "Ver mapa externo", mapTitle: "Mapa de Golden EPG Group",
      sessionOnly: "No se pudo guardar la preferencia. Se aplica solo en esta página."
    },
    en: {
      title: "Your privacy matters",
      description: "You can allow Google Analytics to measure visits and inquiries. Analytics is optional; the advertising pixel is disabled on these pages. External maps load only when you open them.",
      accept: "Allow analytics", reject: "Decline analytics",
      privacy: "Privacy", policy: "Privacy policy",
      language: "Español", langLabel: "Leer en español",
      allowed: "Preference: analytics allowed.", rejected: "Preference: analytics declined.",
      blocked: "Preference saved. Analytics is not active on this page.",
      close: "Close preferences",
      mapText: "The map connects to Google Maps only when you request it.",
      mapButton: "Load external map", mapTitle: "Golden EPG Group map",
      sessionOnly: "Your preference could not be saved. It applies only on this page."
    }
  };
  function read() {
    try {
      var value = JSON.parse(w.localStorage.getItem(KEY));
      var age = Date.now() - (value && value.at);
      if (!value || value.version !== 1 || typeof value.analytics !== "boolean" ||
          (value.lang !== "es" && value.lang !== "en") || typeof value.at !== "number" ||
          !Number.isFinite(age) || age < 0 || age >= MAX_AGE) return null;
      return value;
    } catch (_) { return null; }
  }
  function write(value) {
    try { w.localStorage.setItem(KEY, JSON.stringify(value)); return true; }
    catch (_) { return false; }
  }
  function el(tag, cls, parent) {
    var item = d.createElement(tag);
    if (cls) item.className = cls;
    if (parent) parent.appendChild(item);
    return item;
  }
  function button(cls, parent, action) {
    var item = el("button", cls, parent);
    item.type = "button";
    item.addEventListener("click", action);
    return item;
  }

  var panel = el("section", "epg-privacy-panel", d.body);
  panel.id = "epg-privacy-notice";
  panel.setAttribute("aria-labelledby", "epg-privacy-heading");
  var heading = el("h2", "epg-privacy-title", panel);
  heading.id = "epg-privacy-heading";
  var description = el("p", "epg-privacy-description", panel);
  var actions = el("div", "epg-privacy-actions", panel);
  var accept = button("epg-privacy-choice", actions, function () { decide(true); });
  var reject = button("epg-privacy-choice", actions, function () { decide(false); });
  var status = el("p", "epg-privacy-status", panel);
  status.setAttribute("role", "status");
  var links = el("div", "epg-privacy-links", panel);
  var privacyLink = el("a", "epg-privacy-link", links);
  privacyLink.href = policy;
  privacyLink.target = "_blank";
  privacyLink.rel = "noopener noreferrer";
  var locale = button("epg-privacy-link", links, function () {
    lang = lang === "es" ? "en" : "es";
    render();
  });
  var close = button("epg-privacy-link", links, function () { hide(); opener.focus(); });
  var opener = button("epg-privacy-opener", d.body, function () {
    panel.hidden = false;
    opener.hidden = true;
    reject.focus();
  });
  opener.setAttribute("aria-controls", panel.id);
  var saved = true;
  function render() {
    var t = copy[lang];
    panel.lang = lang;
    heading.textContent = t.title;
    description.textContent = t.description;
    accept.textContent = t.accept;
    reject.textContent = t.reject;
    privacyLink.textContent = t.policy;
    locale.textContent = t.language;
    locale.setAttribute("aria-label", t.langLabel);
    close.textContent = t.close;
    close.hidden = choice === null;
    opener.textContent = t.privacy;
    opener.lang = lang;
    status.textContent = !saved ? t.sessionOnly :
      choice === null ? "" : choice.analytics ? (active ? t.allowed : t.blocked) : t.rejected;
    status.hidden = !status.textContent;
    maps.forEach(function (map) {
      map.placeholder.lang = lang;
      map.label.textContent = t.mapText;
      map.button.textContent = t.mapButton;
      map.frame.title = t.mapTitle;
    });
  }
  function hide() { panel.hidden = true; opener.hidden = false; }
  function show() { panel.hidden = false; opener.hidden = true; }
  function apply(value, canReload) {
    var wasActive = active;
    choice = value;
    if (value && value.analytics) {
      lang = value.lang;
      active = !!(api && api.setConsent(true));
    } else {
      if (value) lang = value.lang;
      if (api) api.setConsent(false);
      active = false;
    }
    render();
    // A reload after a persisted revocation removes the loaded container.
    // Never reload on a failed save, which could restore an older opt-in.
    if (wasActive && (!choice || !choice.analytics) && canReload) w.location.reload();
  }
  function decide(analytics) {
    var value = { version: 1, analytics: analytics, lang: lang, at: Date.now() };
    saved = write(value);
    apply(value, saved);
    if (saved) { hide(); opener.focus(); }
    else show();
  }
  function sync() {
    if (!saved) return;
    var value = read();
    if ((!value && !choice) || (value && choice && value.at === choice.at &&
        value.analytics === choice.analytics && value.lang === choice.lang)) return;
    apply(value, true);
    if (value) hide(); else show();
  }
  d.querySelectorAll("iframe[data-epg-map-src]").forEach(function (frame) {
    var host = frame.parentElement;
    host.classList.add("epg-map-gate");
    frame.setAttribute("referrerpolicy", "no-referrer");
    var placeholder = el("div", "epg-map-placeholder", host);
    var label = el("p", "", placeholder);
    var load = button("epg-map-button", placeholder, function () {
      frame.src = frame.getAttribute("data-epg-map-src");
      frame.removeAttribute("data-epg-map-src");
      placeholder.remove();
      host.classList.remove("epg-map-gate");
      frame.focus();
    });
    maps.push({frame: frame, placeholder: placeholder, label: label, button: load});
  });
  var initial = read();
  apply(initial, false);
  if (initial) hide(); else show();
  w.addEventListener("storage", function (e) { if (e.key === KEY || e.key === null) sync(); });
  w.addEventListener("pageshow", sync);
  w.addEventListener("focus", sync);
})(window, document);
