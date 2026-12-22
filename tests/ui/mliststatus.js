'use strict';
// Mission lists show progress at a glance: green edge = every star, blue edge = solved, none = open, dim = locked.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = []; const must = (c, m) => { if (!c) errs.push(m); };
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa');
  await p.evaluate(() => { App.save.tourSeen = { logic: true, cpu: true }; App.save.logic = { T0: { stars: 1 }, L1: { stars: 2 }, L1b: { stars: 1 } }; App.persist(); App.setTab('logic'); });
  await p.waitForSelector('.mlist .mitem'); await p.waitForTimeout(300);
  const cls = id => p.evaluate((id) => { const e = [...document.querySelectorAll('.mlist .mitem')].find(x => x.textContent.indexOf(id + ' ·') >= 0); return e ? e.className : null; }, id);
  must(/s-done/.test(await cls('L1')), 'two stars = green (s-done)');
  must(/s-part/.test(await cls('L1b')) && /s-part/.test(await cls('T0')), 'one star = blue (s-part)');
  must(!/s-(done|part)/.test(await cls('L2')) && !/lock/.test(await cls('L2')), 'open and unsolved = plain');
  must(/lock/.test(await cls('L3')) && !/s-(done|part)/.test(await cls('L3')), 'locked = dim, no status colour');
  const edge = await p.evaluate(() => { const e = document.querySelector('.mlist .mitem.s-done'); return getComputedStyle(e).borderInlineStartWidth + ' ' + getComputedStyle(e).borderInlineStartColor; });
  must(/^4px /.test(edge), 'the status edge is drawn: ' + edge);
  // CPU list: 3 stars = green
  await p.evaluate(() => { App.save.cpu = { C1: { stars: 3 }, C2: { stars: 1 } }; App.save.cpuSub = 'program'; App.save.lastCpu = 'C3'; App.persist(); App.setTab('cpu'); }); await p.waitForSelector('.mitem.s-done', { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(200);
  const cpuCls = await p.evaluate(() => [...document.querySelectorAll('.mitem')].map(e => e.className));
  must(cpuCls.some(c => /s-done/.test(c)) && cpuCls.some(c => /s-part/.test(c)), 'CPU list also shows status: ' + JSON.stringify(cpuCls.slice(0, 4)));
  console.log(errs.length ? errs.join('\n') : 'mliststatus ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
