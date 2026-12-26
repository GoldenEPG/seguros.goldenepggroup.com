/**
 * Golden EPG Group — Analytics pilot (not for production until consent review).
 * The current GA4 tags are loaded only after explicit analytics consent.
 * Do not use form values, coverage selections, telephone numbers, or customer IDs as analytics parameters.
 * A consent interface must call setConsent(true/false) on every page before production rollout.
 */
(function (w, d) {
  "use strict";

  if (w.GoldenEPGPilotAnalytics) return;
  var CONTAINER_ID = "GTM-MSNJ78XQ";
  var MEASUREMENT_ID = "G-3MTJFL8LXY";
  var DISABLE_KEY = "ga-disable-" + MEASUREMENT_ID;
  var pilotHost = "seguros.goldenepggroup.com";
  var path = w.location.pathname.replace(/\/+$/, "") || "/";
  if (w.location.protocol !== "https:" || w.location.hostname !== pilotHost ||
      (path !== "/" && path !== "/general-liability")) return;

  var consent = false;
  var started = false;
  var revoked = false;
  var ownPhones = ["7136379220", "7135305543"];

  // Conservative pilot: do not start on URLs or referrers with arbitrary
  // query parameters. A numeric Tag Assistant debug flag is allowed.
  // UTM attribution and URL redaction must be reviewed before rollout.
  function safeQuery(url) {
    if (!url.search) return true;
    var entries = Array.from(url.searchParams.entries());
    return entries.length === 1 && entries[0][0] === "gtm_debug" &&
      /^\d{10,16}$/.test(entries[0][1]);
  }

  function eligible() {
    try {
      if (w.navigator && (w.navigator.globalPrivacyControl === true ||
          w.navigator.doNotTrack === "1")) return false;
      var current = new URL(w.location.href);
      if (!safeQuery(current)) return false;
      // Only existing document anchors are allowed in the pilot.
      if (current.hash && !d.getElementById(decodeURIComponent(current.hash.slice(1)))) return false;
      if (d.referrer && !safeQuery(new URL(d.referrer))) return false;
      return true;
    } catch (_) {
      return false;
    }
  }

  function queueTagCommand() {
    w.dataLayer.push(arguments);
  }

  function configureConsent(analytics) {
    return {
      analytics_storage: analytics,
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied"
    };
  }

  // No GTM request, Google measurement cookies, or analytics events from
  // this module until the visitor has explicitly approved analytics.
  function setConsent(granted) {
    if (granted !== true) {
      consent = false;
      if (started) {
        revoked = true;
        w[DISABLE_KEY] = true;
        try { queueTagCommand("consent", "update", configureConsent("denied")); } catch (_) {}
      }
      return false;
    }

    if (started) return consent && !revoked && eligible();
    if (revoked || !eligible()) return false;

    // Never instantiate another container when GTM is already present.
    if (d.querySelector('script[src*="googletagmanager.com/gtm.js"]') ||
        (w.google_tag_manager && w.google_tag_manager[CONTAINER_ID])) return false;

    try {
      w.dataLayer = w.dataLayer || [];
      w[DISABLE_KEY] = false;

      // Queue the actual consent choice before loading the container.
      // A production GTM consent template and consent UI still require review.
      queueTagCommand("consent", "default", configureConsent("granted"));
      queueTagCommand("set", {
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        ads_data_redaction: true
      });
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });

      var tag = d.createElement("script");
      tag.async = true;
      tag.src = "https://www.googletagmanager.com/gtm.js?id=" + CONTAINER_ID;
      consent = true;
      started = true;
      d.head.appendChild(tag);
      return true;
    } catch (_) {
      consent = false;
      revoked = true;
      w[DISABLE_KEY] = true;
      return false;
    }
  }

  function emit(name) {
    if (!consent || !started || revoked || !eligible()) return false;
    try {
      w.dataLayer.push({ event: name });
      return true;
    } catch (_) {
      return false;
    }
  }

  function recordLead() {
    // The existing GTM tag maps this event to GA4 generate_lead.
    return emit("hubspot_form_submit");
  }

  function recordPhoneClick() {
    return emit("phone_click");
  }

  function normalizedPhone(href) {
    if (!/^tel:/i.test(href || "")) return "";
    var n = href.slice(4).replace(/[^0-9]/g, "");
    return n.length === 11 && n.charAt(0) === "1" ? n.slice(1) : n;
  }

  d.addEventListener("click", function (e) {
    if (e.isTrusted !== true || e.defaultPrevented) return;
    var link = e.target && e.target.closest && e.target.closest("a[href]");
    if (!link) return;
    if (ownPhones.indexOf(normalizedPhone(link.getAttribute("href"))) !== -1) {
      recordPhoneClick();
    }
  }, true);

  w.GoldenEPGPilotAnalytics = Object.freeze({
    setConsent: setConsent,
    recordLead: recordLead,
    recordPhoneClick: recordPhoneClick
  });
})(window, document);
