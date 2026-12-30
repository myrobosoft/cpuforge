'use strict';
// Persian screens: number lists read in their real order, judge messages are Persian, canvas labels are not cut off.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForSelector('[data-menu-grid]');
  await p.evaluate(() => { App.save.seen = true; App.save.unlockAll = true; App.save.tourSeen = new Proxy({}, { get: () => true }); App.persist(); });
  const go = async tab => { await p.evaluate(t => App.setTab(t), tab); await p.waitForTimeout(250); };
  const press = async re => { await p.evaluate(s => { const x = [...document.querySelectorAll('main button')].find(y => new RegExp(s).test(y.textContent) && !y.disabled); x && x.click(); }, re); await p.waitForTimeout(600); };
  // digits and minus signs in the order they sit on screen, left to right (line by line)
  const onScreen = sel => p.locator(sel).first().evaluate(el => {
    const out = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) for (let i = 0; i < n.textContent.length; i++) if (/[0-9\-]/.test(n.textContent[i])) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const q = r.getBoundingClientRect(); out.push({ c: n.textContent[i], x: q.x, y: Math.round(q.y / 10) }); }
    return out.sort((a, b) => a.y - b.y || a.x - b.x).map(o => o.c).join('');
  });
  const written = sel => p.locator(sel).first().evaluate(el => el.textContent.replace(/[^0-9\-]/g, ''));
  await go('cluster');
  for (const sel of ['[data-cl-in]', '[data-cl-want]']) must(await onScreen(sel) === await written(sel), 'cluster list order ' + sel + ': ' + await onScreen(sel) + ' vs ' + await written(sel));
  await go('robot'); await press('اسمبل و'); await press('داوری');
  const main = () => p.locator('main').innerText();
  must(!/finish bar|left the track|hit an obstacle/.test(await main()) && /نوار پایان|مسیر|مانع/.test(await main()), 'robot judge speaks Persian');
  must(await p.locator('[data-rb-chart]').evaluate(c => getComputedStyle(c).direction === 'ltr' && Math.abs(c.width - c.clientWidth) <= 2), 'signal chart drawn at its own size, labels left to right');
  must(await p.locator('[data-hint-kb]').count() === 0 || !(await p.locator('[data-hint-kb]').isVisible()), 'no keyboard instructions here');
  must(await p.locator('[data-rb-io]').evaluate(e => e.textContent.split('\n').length > 4 && [...e.querySelectorAll('code')].every(c => c.getClientRects().length === 1)), 'robot help: one item per line, instructions not split');
  await go('mach'); await press('اسمبل و'); await press('داوری');
  must(!/Program counter/.test(await main()) && /از انتهای برنامه بیرون رفت/.test(await main()), 'machine judge speaks Persian');
  await go('logic'); must(await p.locator('[data-hint-kb]').isVisible() === false, 'keyboard help hidden on a touch screen');
  for (const tab of ['cluster', 'plc']) { await go(tab); must(await p.locator('[data-help-lines]').evaluate(e => getComputedStyle(e).direction === 'rtl' && e.textContent.split('\n').length > 5), tab + ': syntax help one item per line'); }
  console.log(errs.length ? errs.join('\n') : 'fareading ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
