'use strict';
// v2.81.0 phone fit: a one-row header inside a lab, square sprite pixels, short cards in the contest list,
// and no sideways scroll in any lab.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  for (const [lang, w] of [['en', 360], ['fa', 390]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 800 }, isMobile: true, hasTouch: true }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(String(e)));
    await p.goto('file://' + ROOT + '/dist/index.html?lang=' + lang); await p.waitForSelector('[data-menu-grid]');
    await p.evaluate(() => { App.save.seen = true; App.save.unlockAll = true; App.save.tourSeen = new Proxy({}, { get: () => true }); App.persist(); });
    for (const k of ['logic', 'quick', 'icons', 'story', 'bughunt', 'asmschool', 'codeschool', 'cpu', 'mach', 'chal', 'contest', 'chip8', 'plc', 'robot', 'cluster', 'arcade', 'gfx', 'console', 'computer']) {
      await p.evaluate(x => App.setTab(x), k); await p.waitForTimeout(150);
      const g = await p.evaluate(() => ({ head: document.querySelector('header.top').getBoundingClientRect().height, over: document.documentElement.scrollWidth - innerWidth,
        cut: (n => n.scrollWidth - n.clientWidth)(document.querySelector('.labname')),
        menu: (r => r.width > 40 && r.left >= 0 && r.right <= innerWidth)(document.querySelector('.menubtn').getBoundingClientRect()) }));
      must(g.cut <= 1, lang + ' ' + k + ': the lab name is whole (cut ' + g.cut + ' px)');
      must(g.head <= 72, lang + ' ' + k + ': one-row header (' + Math.round(g.head) + ' px)');
      must(g.over <= 1 && g.menu, lang + ' ' + k + ': fits the width, menu button on screen ' + JSON.stringify(g));
    }
    await p.evaluate(() => App.setTab('contest')); await p.waitForTimeout(200);
    const hs = await p.$$eval('.mlist .mitem', x => x.map(e => Math.round(e.getBoundingClientRect().height)));
    must(hs.length > 3 && Math.max(...hs) <= 64, lang + ': contest cards are short ' + hs.slice(0, 4));
    await p.evaluate(() => App.setTab('arcade')); await p.waitForTimeout(200);
    const px = await p.$$eval('.px', x => x.slice(0, 8).map(e => [e.offsetWidth, e.offsetHeight]));
    must(px.length === 8 && px.every(s => s[0] === s[1]), lang + ': sprite pixels are square ' + JSON.stringify(px[0]));
    await p.evaluate(() => App.setTab('console')); await p.waitForTimeout(200);
    const out = await p.evaluate(() => { const h = document.querySelector('.handheld').getBoundingClientRect();
      return [...document.querySelectorAll('.handheld [data-cn-key]')].filter(e => { const r = e.getBoundingClientRect(); return r.left < h.left || r.right > h.right || r.top < h.top || r.bottom > h.bottom; }).map(e => e.textContent); });
    must(out.length === 0, lang + ': handheld keys stay inside the device ' + out);
    // the settings menu must be reachable to its last button on a short screen (upright and sideways)
    for (const [vw, vh] of [[w, 640], [740, 360]]) {
      await p.setViewportSize({ width: vw, height: vh }); await p.evaluate(() => App.setTab('logic')); await p.waitForTimeout(200);
      await p.click('details.cfg > summary'); await p.waitForTimeout(100);
      const last = p.locator('.cfg-pop button.danger'); await last.scrollIntoViewIfNeeded();
      const hit = await last.evaluate(e => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.top >= 0 && r.bottom <= innerHeight && e.contains(t); });
      must(hit, lang + ' ' + vw + 'x' + vh + ': the last settings button can be reached');
      await p.click('details.cfg > summary');
    }
    await ctx.close();
  }
  console.log(errs.length ? errs.join('\n') : 'phonefit ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
