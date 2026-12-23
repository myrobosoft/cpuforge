'use strict';
// v2.70.1: the first screen on a phone wraps its "already know this" text instead of squeezing it, mission names are not
// cut short, and the header buttons are finger-sized.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  for (const lang of ['en', 'fa']) {
    const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, locale: lang }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(String(e)));
    await p.goto('file://' + ROOT + '/dist/index.html?lang=' + lang); await p.waitForSelector('[data-knowit]');
    const k = await p.evaluate(() => { const row = document.querySelector('[data-knowit]'), sp = row.querySelector('span'), btn = row.querySelector('button'); const rs = sp.getBoundingClientRect(), rb = btn.getBoundingClientRect(); return { w: rs.width, lines: Math.round(rs.height / parseFloat(getComputedStyle(sp).lineHeight || 20)), below: rb.top >= rs.bottom - 1 || rs.width > 200 }; });
    must(k.w > 200, lang + ': the know-it text is not squeezed (' + Math.round(k.w) + ' px wide)');
    must(k.lines <= 4, lang + ': it takes few lines (' + k.lines + ')');
    const hb = await p.evaluate(() => [...document.querySelectorAll('header.top .top-tools button, header.top .top-tools summary')].map(e => { const r = e.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); }));
    must(hb.length >= 4 && hb.every(s => parseInt(s) >= 44 && parseInt(s.split('x')[1]) >= 44), lang + ': header buttons are at least 44 px: ' + hb);
    must(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), lang + ': no sideways scroll');
    await p.evaluate(() => { App.save.seen = true; App.setTab('logic'); }); await p.waitForSelector('.mlist .mitem');
    const cut = await p.evaluate(() => [...document.querySelectorAll('.mlist .mitem span:first-child')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.slice(0, 30)));
    must(cut.length <= 2, lang + ': mission names mostly whole, cut: ' + JSON.stringify(cut));
    await ctx.close();
  }
  console.log(errs.length ? errs.join('\n') : 'phonelayout ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
