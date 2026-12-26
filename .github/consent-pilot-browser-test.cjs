/**
 * Browser regression test. Run locally with Playwright and Chromium installed.
 * Every HTTP request is intercepted; no production services are contacted.
 */
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "..");
const origin = "https://seguros.goldenepggroup.com";
const key = "golden_epg_analytics_preference_v1";
const assets = ["/assets/epg-analytics-pilot.js", "/assets/epg-consent-pilot.js", "/assets/epg-consent-pilot.css"];
(async () => {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
    args: ["--no-sandbox"]
  });
  let completed = 0;
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const requests = [];
    await ctx.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin === origin && (url.pathname === "/" || url.pathname === "/general-liability/")) {
        return route.fulfill({ contentType: "text/html", body: fs.readFileSync(path.join(root, url.pathname === "/" ? "index.html" : "general-liability/index.html")) });
      }
      if (url.origin === origin && assets.includes(url.pathname)) {
        return route.fulfill({ contentType: url.pathname.endsWith(".css") ? "text/css" : "text/javascript", body: fs.readFileSync(path.join(root, url.pathname.slice(1))) });
      }
      requests.push(url.href);
      // No outbound network; GTM itself is merely a harmless test stub.
      return route.fulfill({ status: 200, contentType: route.request().resourceType() === "script" ? "text/javascript" : "text/plain", body: "" });
    });
    const page = await ctx.newPage();
    const notice = page.locator("#epg-privacy-notice");
    const privacy = page.locator(".epg-privacy-opener");
    const count = part => requests.filter(u => u.includes(part)).length;
    const gtm = () => count("googletagmanager.com/gtm.js");
    const meta = () => count("connect.facebook.net") + count("facebook.com/tr");
    const maps = () => count("google.com/maps?");
    const visit = async suffix => { await page.goto(origin + suffix); await page.waitForSelector("#epg-privacy-notice", {state:"attached"}); };
    await visit("/");
    assert(await notice.isVisible());
    assert.equal(gtm(), 0); assert.equal(meta(), 0); assert.equal(maps(), 0);
    assert.equal(await page.evaluate(() => window.GoldenEPGPilotAnalytics.recordLead()), false);
    const dimensions = await notice.boundingBox();
    assert(dimensions && dimensions.x >= 0 && dimensions.width <= 390 && dimensions.y >= 0);
    completed++;
    await notice.getByRole("button", {name:"English"}).click();
    assert(await notice.getByRole("heading",{name:"Your privacy matters"}).isVisible());
    await notice.getByRole("button",{name:"Decline analytics"}).click();
    assert(await privacy.isVisible()); assert.equal(gtm(), 0);
    assert.equal(await page.evaluate(k => JSON.parse(localStorage.getItem(k)).analytics, key), false);
    completed++;
    await visit("/general-liability/");
    assert(!(await notice.isVisible())); assert.equal(await privacy.innerText(), "Privacy"); assert.equal(gtm(), 0);
    completed++;
    await privacy.click();
    await notice.getByRole("button",{name:"Allow analytics"}).click();
    await page.waitForFunction(() => !!document.querySelector('script[src*="googletagmanager.com/gtm.js"]'));
    await page.waitForTimeout(200);
    assert.equal(gtm(), 1); assert.equal(meta(), 0); assert.equal(maps(), 0);
    const events = await page.evaluate(() => {
      window.GoldenEPGPilotAnalytics.recordLead();
      window.GoldenEPGPilotAnalytics.recordPhoneClick();
      return window.dataLayer.filter(x => x.event).map(x => x.event);
    });
    assert.deepEqual(events.slice(-2), ["hubspot_form_submit", "phone_click"]);
    completed++;
    await page.locator(".epg-map-button").click({force:true});
    await page.waitForFunction(() => !!document.querySelector("iframe[src*='google.com/maps?']"));
    await page.waitForTimeout(200);
    assert.equal(maps(), 1); assert.equal(meta(), 0);
    completed++;
    await privacy.click();
    await Promise.all([page.waitForNavigation(), notice.getByRole("button",{name:"Decline analytics"}).click()]);
    assert.equal(gtm(), 1); assert.equal(meta(), 0);
    assert.equal(await page.evaluate(() => window.GoldenEPGPilotAnalytics.recordLead()), false);
    completed++;
    await page.evaluate(k => localStorage.setItem(k, JSON.stringify({version:1,analytics:true,lang:"es",at:Date.now()-181*86400000})), key);
    await visit("/");
    assert(await notice.isVisible()); assert.equal(gtm(),1);
    completed++;
    await page.evaluate(k => localStorage.setItem(k, JSON.stringify({version:1,analytics:true,lang:"es",at:Date.now()})), key);
    await visit("/?utm_source=test");
    assert.equal(gtm(),1); assert(await privacy.isVisible());
    await privacy.click();
    assert(await notice.getByText("Preferencia guardada. La analítica no está activa en esta página.").isVisible());
    completed++;
    await visit("/");
    await page.waitForTimeout(200);
    assert.equal(gtm(),2); assert.equal(meta(),0);
    const page2 = await ctx.newPage();
    await page2.goto(origin+"/general-liability/");
    await page2.waitForSelector(".epg-privacy-opener");
    await page2.waitForTimeout(200);
    assert.equal(gtm(),3);
    await page.bringToFront();
    await page.locator(".epg-privacy-opener").click();
    await Promise.all([page.waitForNavigation(), page2.waitForNavigation(), page.locator("#epg-privacy-notice").getByRole("button",{name:"Rechazar analítica"}).click()]);
    assert.equal(gtm(),3); assert.equal(meta(),0);
    completed++;
    // Desktop: notice fits within viewport.
    await page.setViewportSize({width:1440,height:900});
    await page.evaluate(k => localStorage.removeItem(k), key);
    await visit("/");
    const desktop = await notice.boundingBox();
    assert(desktop && desktop.x >= 0 && desktop.y >= 0 && desktop.x + desktop.width <= 1440);
    completed++;
    console.log("PASS: " + completed + " browser consent scenarios (all network intercepted)");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
