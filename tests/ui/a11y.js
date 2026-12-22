'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(300);
  await p.evaluate(() => { window.App.save.unlockAll = true; });
  // 1. the announcer speaks when a mission is won (fa and en)
  for (const lang of ['fa', 'en']) {
    await p.evaluate(l => { window.App.lang = l; window.App.won(3, 0); }, lang); await p.waitForTimeout(120);
    const m = await p.evaluate(() => { const a = document.querySelector('[data-announcer]'); return a ? { t: a.textContent, role: a.getAttribute('role'), live: a.getAttribute('aria-live') } : null; });
    if (!m || m.role !== 'status' || m.live !== 'polite') errs.push(lang + ': announcer region missing/wrong ' + JSON.stringify(m));
    else if (!/3/.test(m.t) || (lang === 'en' ? !/star/.test(m.t) : !/ستاره/.test(m.t))) errs.push(lang + ': announcer text wrong: ' + m.t);
  }
  // 2. result boxes are live regions, canvases have names — on every tab that has them
  const tabs = ['logic', 'cpu', 'plc', 'robot', 'mach', 'console', 'gfx', 'contest', 'cluster'];
  const report = [];
  for (const k of tabs) {
    const r = await p.evaluate(tab => { try { window.App.setTab(tab); } catch (e) { return { err: e.message }; }
      const vis = e => { const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0; };
      const cvs = [...document.querySelectorAll('canvas')].filter(vis);
      return { tab, cvs: cvs.length, unnamed: cvs.filter(c => !c.getAttribute('aria-label')).length, live: document.querySelectorAll('[aria-live][role=status]:not([data-announcer])').length }; }, k);
    await p.waitForTimeout(150); report.push(JSON.stringify(r));
    if (r.err) errs.push(k + ': ' + r.err);
    else if (r.unnamed) errs.push(k + ': ' + r.unnamed + ' canvas without aria-label');
  }
  const logic = await p.evaluate(() => { window.App.setTab('logic'); return document.querySelectorAll('[aria-live][role=status]:not([data-announcer])').length; });
  if (!logic) errs.push('logic: no live result box');
  console.log(report.join('\n'));
  console.log(errs.length ? errs.join('\n') : 'a11y ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
