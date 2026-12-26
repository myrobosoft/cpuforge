'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForSelector('[data-continue]');
  must(await p.locator('[data-continue]').getAttribute('data-continue') === 'logic:T0', 'new player is sent to the tutorial');
  must(/شروع بازی/.test(await p.locator('[data-continue]').innerText()), 'first label is "start"');
  must(!/در برنامه/.test(await p.innerText('body')), 'no era is marked "planned" any more');
  must(await p.locator('[data-era-open]').count() >= 9, 'eras 4-6 link to real tabs: ' + await p.locator('[data-era-open]').count());
  await p.click('[data-continue]'); await p.waitForTimeout(500);
  must(await p.evaluate(() => App.tab === 'logic' && App.save.lastLogic === 'T0'), 'continue opens the tutorial mission');
  // fake progress: solve the first four logic missions and the whole CPU track
  await p.evaluate(() => { const M = window.Missions; M.LOGIC.filter(m => !m.optional).slice(0, 4).forEach(m => { App.save.logic[m.id] = { stars: 1, best: 5 }; }); App.persist(); App.setTab('roadmap'); });
  await p.waitForSelector('[data-continue]');
  const nx = await p.evaluate(() => window.Missions.LOGIC.filter(m => !m.optional)[4].id);
  must(await p.locator('[data-continue]').getAttribute('data-continue') === 'logic:' + nx, 'continue points at the 5th logic mission ' + nx);
  must(/ادامه/.test(await p.locator('[data-continue]').innerText()), 'later label is "continue"');
  await p.evaluate(() => { const M = window.Missions; M.LOGIC.forEach(m => { App.save.logic[m.id] = { stars: 1, best: 5 }; }); M.CPU.filter(m => !m.optional).slice(0, 2).forEach(m => { App.save.cpu[m.id] = { stars: 1 }; }); App.setTab('roadmap'); });
  await p.waitForSelector('[data-continue]');
  const cn = await p.evaluate(() => window.Missions.CPU.filter(m => !m.optional)[2].id);
  must(await p.locator('[data-continue]').getAttribute('data-continue') === 'cpu:' + cn, 'then the CPU track: ' + cn);
  await p.click('[data-continue]'); await p.waitForTimeout(500);
  must(await p.evaluate(() => App.tab === 'cpu' && App.save.lastCpu), 'cpu mission opened');
  await p.evaluate(() => { const M = window.Missions; M.CPU.forEach(m => { App.save.cpu[m.id] = { stars: 3 }; }); App.save.plc = { stars: { P1: 3 }, src: {} }; App.setTab('roadmap'); });
  await p.waitForSelector('[data-continue]');
  const fr = await p.locator('[data-continue]').getAttribute('data-continue');
  must(/^(chal|contest|mach|robot|cluster|console|computer):$/.test(fr), 'after the guided tracks it suggests the least-played tab: ' + fr);
  must(!/undefined|NaN/.test(await p.innerText('body')), 'no undefined');
  const r1 = await p.$eval('[data-reel]', e => e.getAttribute('data-reel')); await p.waitForTimeout(450);
  const r2 = await p.$eval('[data-reel]', e => e.getAttribute('data-reel'));
  if (r1 === r2) errs.push('reel not animating ' + r1);
  const lit = await p.$eval('[data-reel]', e => { const d = e.getContext('2d').getImageData(0, 0, e.width, e.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] > 200) n++; return n; });
  if (lit < 20) errs.push('reel canvas empty');
  await p.click('[data-reel-go=console]'); await p.waitForTimeout(300);
  if (!(await p.$('[data-cn-lang]'))) errs.push('reel button did not open console');
  // main menu: every lab is one tap away, and one tap (or the browser's back button) returns
  await p.evaluate(() => App.setTab('roadmap')); await p.waitForTimeout(200);
  const tiles = await p.$$eval('[data-menu]', x => x.map(e => e.getAttribute('data-menu')));
  const all = await p.evaluate(() => [].concat.apply([], App.WORLDS.map(w => w.tabs)));
  if (tiles.join() !== all.join() || tiles.length !== 13) errs.push('menu tiles ' + tiles);
  for (const k of tiles) {
    await p.click('[data-menu=' + k + ']'); await p.waitForTimeout(150);
    if (await p.evaluate(() => App.tab) !== k || await p.$('nav.tabs') || await p.$('nav.worlds') || !(await p.$('[data-labname=' + k + ']'))) errs.push('lab ' + k + ' did not open alone');
    if (k === 'cpu') await p.goBack(); else await p.click('[data-world=roadmap]');
    await p.waitForTimeout(150);
    if (await p.evaluate(() => App.tab) !== 'roadmap' || !(await p.$('[data-menu-grid]'))) errs.push('no way back from ' + k);
  }
  // back closes what is on top first, and only then leaves the lab
  await p.click('[data-menu=logic]'); await p.waitForTimeout(150);
  await p.click('[data-help]'); await p.waitForTimeout(150); await p.goBack(); await p.waitForTimeout(250);
  if (await p.evaluate(() => App.tab) !== 'logic' || await p.$('.modal-bg')) errs.push('back should only close help');
  await p.click('[data-full]'); await p.waitForTimeout(150); await p.goBack(); await p.waitForTimeout(250);
  if (await p.evaluate(() => App.tab) !== 'logic' || await p.$('.bench.full')) errs.push('back should only leave full screen');
  await p.goBack(); await p.waitForTimeout(250);
  if (await p.evaluate(() => App.tab) !== 'roadmap') errs.push('third back should reach the menu');

  // G5: profile + achievements (fresh save)
  await p.evaluate(() => { App.resetSave(); App.tab = 'roadmap'; }); await p.waitForTimeout(500); await p.reload(); await p.waitForTimeout(600);
  if ((await p.$eval('[data-profile]', e => e.getAttribute('data-profile'))) !== 'novice') errs.push('new player should be novice');
  await p.evaluate(() => { App.save.logic.L1 = { stars: 2, best: 6 }; App.persist(); App.won(2, 0); });
  await p.waitForTimeout(1500);
  const toast = await p.evaluate(() => document.body.innerText.includes('دستاورد جدید') || document.body.innerText.includes('New achievement'));
  if (!toast) errs.push('no achievement toast');
  await p.evaluate(() => { App.setTab('logic'); App.setTab('roadmap'); }); await p.waitForTimeout(300);
  const got = await p.$$eval('[data-ach$=":1"]', x => x.length), total = await p.$$eval('[data-ach]', x => x.length);
  if (got < 2 || total < 12) errs.push('achievement grid ' + got + '/' + total);
  const star = await p.$eval('[data-pf-total]', e => +e.getAttribute('data-pf-total'));
  if (star !== 2) errs.push('profile total ' + star);
  await p.evaluate(() => { App.save.ach = null; delete App.save.ach; });
  console.log(errs.length ? errs.join('\n') : 'hub ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
