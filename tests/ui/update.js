'use strict';
// Update awareness: manual "check for updates" (GitHub latest release, mocked), the "new version downloaded" bar
// driven by the service-worker controllerchange event, and the one-time persistent-storage request.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const ctx = await b.newContext({ ...devices['iPhone 13'] }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  let mode = 'newer', hits = 0;
  await p.route('https://api.github.com/**', r => {
    hits++;
    if (mode === 'fail') return r.abort();
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ tag_name: mode === 'newer' ? 'v99.0.0' : 'v' + current }) });
  });
  let current = '0.0.0';
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa');
  current = await p.evaluate(() => APP_INFO.version);
  must(hits === 0, 'no network call before the button is pressed (' + hits + ')');
  must(await p.evaluate(() => App.vnewer('2.10.0', '2.9.9') && !App.vnewer('2.9.9', '2.10.0') && !App.vnewer('2.64.0', '2.64.0') && App.vnewer('v3.0.0', '2.99.9')), 'version compare');

  await p.evaluate(() => { App.save.tourSeen = { logic: true, cpu: true }; App.persist(); });
  await p.click('[data-cfg] summary');
  await p.waitForSelector('[data-upd-check]', { timeout: 3000 });
  must(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the open settings popover does not widen the phone page');
  await p.click('[data-upd-check]'); await p.waitForTimeout(500);
  const t1 = await p.textContent('[data-upd-res]');
  must(/99\.0\.0/.test(t1) && await p.locator('[data-upd-link]').count() === 1, 'newer release shown with a link: ' + t1);
  must((await p.getAttribute('[data-upd-link]', 'href')).includes('/releases/latest'), 'link goes to the releases page');
  mode = 'same'; await p.click('[data-upd-check]'); await p.waitForTimeout(500);
  must(/✓/.test(await p.textContent('[data-upd-res]')) && await p.locator('[data-upd-link]').count() === 0, 'same version says up to date');
  mode = 'fail'; await p.click('[data-upd-check]'); await p.waitForTimeout(500);
  must((await p.textContent('[data-upd-res]')).length > 4 && await p.locator('[data-upd-link]').count() === 0, 'offline gives a calm failure message');

  // service worker: first install (no controller) must stay silent; a later controllerchange shows the bar
  const r = await p.evaluate(() => {
    const mk = c => { const t = new EventTarget(); t.controller = c; return t; };
    document.querySelectorAll('[data-upd-bar]').forEach(x => x.remove()); window.__cfUpdate = false;
    const first = mk(null); window.__cfWatchSW(first); first.dispatchEvent(new Event('controllerchange'));
    const silent = !window.__cfUpdate && !document.querySelector('[data-upd-bar]');
    const upd = mk({}); window.__cfWatchSW(upd); upd.dispatchEvent(new Event('controllerchange'));
    return { silent, flag: window.__cfUpdate, bar: !!document.querySelector('[data-upd-bar]') };
  });
  must(r.silent, 'first install shows no bar'); must(r.flag && r.bar, 'an update shows the bar');
  await p.screenshot({ path: process.env.SHOT || '/tmp/upd.png' });
  const geo = await p.evaluate(() => { const bar = document.querySelector('[data-upd-bar]').getBoundingClientRect(), nav = document.querySelector('.worldbar, nav, .bottombar'); return { bar: [Math.round(bar.top), Math.round(bar.bottom)], vh: innerHeight, w: bar.width, nav: nav ? Math.round(nav.getBoundingClientRect().top) : null }; });
  must(geo.bar[1] <= geo.vh && geo.w <= 390, 'bar fits the phone viewport ' + JSON.stringify(geo));
  must(geo.nav == null || geo.bar[1] <= geo.nav + 2, 'bar sits above the bottom bar ' + JSON.stringify(geo));
  await p.click('[data-upd-later]'); must(await p.locator('[data-upd-bar]').count() === 0, 'Later hides the bar');
  await p.evaluate(() => { window.__reloaded = 0; App.reloadNow = () => { window.__reloaded++; }; App.showUpdate(); });
  await p.click('[data-upd-reload]'); must(await p.evaluate(() => window.__reloaded) === 1, 'Reload now calls reloadNow');

  // persistent storage: asked once, only when there is progress
  const ps = await p.evaluate(() => {
    let n = 0; Object.defineProperty(navigator, 'storage', { value: { persist: () => { n++; return Promise.resolve(true); } }, configurable: true });
    App.save.persistAsked = false; App.save.logic = {}; App.save.cpu = {}; App.askPersist(); const none = n;
    App.save.logic = { T0: { stars: 2 } }; App.askPersist(); App.askPersist(); return { none, once: n, flag: App.save.persistAsked };
  });
  must(ps.none === 0, 'no request without progress'); must(ps.once === 1 && ps.flag, 'one request once there are stars');
  const calm = await p.evaluate(() => { App.save.calm = true; App.persist(); App.setTab('logic'); return document.documentElement.classList.contains('calm'); });
  must(calm, 'calm setting adds the html.calm class');
  console.log(errs.length ? errs.join('\n') : 'update ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
