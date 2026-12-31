'use strict';
// Accessibility and safety basics: every control has a name, every screen one h1, text contrast on the cream and dark
// themes is at least 4.5:1 (3:1 large), the security policy blocks nothing the game needs, the manifest matches.
const fs = require('fs'), http = require('http'), ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
const TABS = ['roadmap', 'logic', 'quick', 'icons', 'story', 'bughunt', 'asmschool', 'codeschool', 'cpu', 'mach', 'chal', 'contest', 'chip8', 'plc', 'robot', 'cluster', 'arcade', 'gfx', 'console', 'computer'];
(async () => {
  const errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const man = JSON.parse(fs.readFileSync(ROOT + '/dist/manifest.webmanifest', 'utf8'));
  must(man.lang === 'en' && man.dir === 'ltr', 'manifest matches the default language');
  const srv = http.createServer((q, r) => { const f = ROOT + '/dist' + q.url.split('?')[0].replace(/\/$/, '/index.html'); fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', /\.js$/.test(f) ? 'text/javascript' : /\.html$/.test(f) ? 'text/html; charset=utf-8' : /manifest/.test(f) ? 'application/manifest+json' : 'image/png'); r.end(d); }); });
  await new Promise(ok => srv.listen(0, ok));
  const b = await chromium.launch();
  for (const [url, light, lang] of [['http://localhost:' + srv.address().port + '/index.html', false, 'en'], ['file://' + ROOT + '/dist/index.html', true, 'fa']]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage(), mode = (light ? 'light ' : 'dark ') + lang;
    p.on('pageerror', e => errs.push(String(e)));
    p.on('console', m => { if (/Content Security Policy/i.test(m.text())) errs.push('FAIL ' + mode + ' CSP: ' + m.text().slice(0, 160)); });
    await p.goto(url + '?lang=' + lang); await p.waitForSelector('[data-menu-grid]');
    await p.evaluate(l => { App.save.seen = true; App.save.unlockAll = true; App.save.light = l; App.save.tourSeen = new Proxy({}, { get: () => true }); App.persist(); }, light);
    for (const k of TABS) {
      await p.evaluate(x => App.setTab(x), k); await p.waitForTimeout(250);
      const r = await p.evaluate(() => {
        const vis = e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
        const rgb = s => { const v = (s.match(/[\d.]+/g) || [0, 0, 0, 0]).map(Number); return s.startsWith('color(') ? v.map((x, i) => i < 3 ? x * 255 : x) : v; };
        const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
        const bgOf = el => { for (let x = el; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.backgroundImage !== 'none') return null; const c = rgb(s.backgroundColor); if (c.length < 4 || c[3] > .9) return c; } return rgb(getComputedStyle(document.body).backgroundColor); };
        const low = [];
        for (const el of document.querySelectorAll('body *')) {
          if (el.closest('svg,canvas,[aria-hidden=true],button:disabled') || !vis(el) || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1)) continue;
          const s = getComputedStyle(el), bg = bgOf(el); if (!bg || +s.opacity < 1) continue;
          const a = lum(rgb(s.color)), c = lum(bg), ratio = (Math.max(a, c) + .05) / (Math.min(a, c) + .05), big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700);
          if (ratio < (big ? 3 : 4.5)) low.push(el.tagName + '.' + String(el.className).slice(0, 18) + ' ' + ratio.toFixed(2) + ' "' + el.textContent.trim().slice(0, 18) + '"');
        }
        const nameless = [...document.querySelectorAll('input:not([type=hidden]),select,textarea')].filter(e => vis(e) && !e.getAttribute('aria-label') && !(e.labels && e.labels.length) && !e.title).map(e => e.tagName + [...e.attributes].map(a => a.name).join(','));
        return { low: [...new Set(low)], nameless, h1: [...document.querySelectorAll('h1')].filter(vis).length };
      });
      must(!r.low.length, mode + ' ' + k + ' contrast: ' + r.low.slice(0, 4).join(' | '));
      must(!r.nameless.length, mode + ' ' + k + ' unnamed controls: ' + r.nameless.slice(0, 3));
      must(r.h1 === 1, mode + ' ' + k + ' has ' + r.h1 + ' h1');
    }
    await ctx.close();
  }
  srv.close();
  console.log(errs.length ? errs.join('\n') : 'standards ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
