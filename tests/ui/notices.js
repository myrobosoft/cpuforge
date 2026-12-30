'use strict';
// The notices above a lab share one row on a laptop, and no empty headings are shown before a program runs.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  for (const lang of ['fa', 'en']) {
    for (const width of [1366, 390]) {
      const ctx = await b.newContext({ viewport: { width, height: 700 } }), p = await ctx.newPage();
      p.on('pageerror', e => errs.push(String(e)));
      await p.goto('file://' + ROOT + '/dist/index.html?lang=' + lang); await p.waitForSelector('[data-menu-grid]');
      for (const tab of ['mach', 'plc', 'cpu', 'contest', 'logic', 'asmschool', 'bughunt']) {
        await p.evaluate(t => App.setTab(t), tab); await p.waitForTimeout(350);
        const r = await p.evaluate(() => { const n = document.querySelector('[data-notices]'); return { n: n.children.length, h: n.getBoundingClientRect().height, over: document.documentElement.scrollWidth - innerWidth, empty: [...document.querySelectorAll('main h4')].filter(e => { const x = e.nextElementSibling; return !x || !x.textContent.trim() && !x.querySelector('svg,canvas,input,button'); }).map(e => e.textContent) }; });
        if (width === 1366) must(r.h <= 70, lang + ' ' + tab + ': notices take one row (' + r.h + 'px, ' + r.n + ')');
        must(r.over <= 1, lang + ' ' + width + ' ' + tab + ': no sideways scroll');
        must(!r.empty.length, lang + ' ' + tab + ': empty heading ' + r.empty.join(', '));
      }
      await p.evaluate(() => App.setTab('contest')); await p.waitForTimeout(300);
      await p.click('[data-notices] .labintro summary');
      must(await p.locator('[data-notices] .labintro p').isVisible(), lang + ' ' + width + ': "about" opens');
      await p.evaluate(() => App.setTab('plc')); await p.locator('[data-pl-code]').fill('Q0 = I0'); await p.locator('[data-pl-scan]').click(); await p.waitForTimeout(200);
      await ctx.close();
    }
  }
  console.log(errs.length ? errs.join('\n') : 'notices ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
