'use strict';
// Share a circuit as a link: copy link -> open "...#c=CODE" in a fresh browser -> the circuit is there.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
const { REF, build } = require(ROOT + '/tests/ref_logic.js');
(async () => {
  const b = await chromium.launch(); const errs = []; const must = (c, m) => { if (!c) errs.push(m); };
  const fresh = async (hash, seed) => {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push('pageerror ' + e.message));
    await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); if (seed) { await p.evaluate(seed); await p.reload(); }
    await p.goto('file://' + ROOT + '/dist/index.html?lang=fa' + hash); await p.waitForTimeout(700); return p;
  };
  // 1. sender: copy link
  const { c } = build('L2', REF.L2);
  const sctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const sp = await sctx.newPage();
  sp.on('pageerror', e => errs.push('pageerror ' + e.message));
  await sp.goto('file://' + ROOT + '/dist/index.html?lang=fa');
  await sp.evaluate((c) => { App.save.tourSeen = { logic: true, cpu: true }; App.save.unlockAll = true; App.save.circuits.L2 = c; App.save.lastLogic = 'L2'; App.persist(); App.setTab('logic'); }, c);
  await sp.waitForSelector('.sharebox'); await sp.click('.sharebox summary'); await sp.click('[data-cc-link]');
  const link = await sp.inputValue('[data-code]'); must(/#c=CFC1\./.test(link), 'link has #c=CFC1.: ' + link.slice(0, 60));
  const hash = '#c=' + link.split('#c=')[1];
  // 2. receiver with L2 unlocked
  const seed = () => { localStorage.setItem('cpuforge.v1', JSON.stringify({ unlockAll: true, tourSeen: { logic: true, cpu: true } })); };
  const rp = await fresh(hash, `(${seed})()`);
  must(await rp.evaluate(() => App.tab) === 'logic', 'opens the logic tab');
  must(await rp.evaluate(() => App.save.lastLogic) === 'L2', 'opens mission L2');
  must(await rp.evaluate(() => location.hash) === '', 'hash is cleared');
  // solve it: the shared circuit is the reference solution
  await rp.click('button.primary:has-text("✔")'); await rp.waitForTimeout(500);
  must(await rp.locator('[data-best]').count() === 1, 'the shared circuit solves the mission for the receiver');
  // 2b. the same link opened as a brand-new page load (not a hash change)
  const bctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await bctx.addInitScript(seed);
  const bp = await bctx.newPage(); bp.on('pageerror', e => errs.push('pageerror ' + e.message));
  await bp.goto('file://' + ROOT + '/dist/index.html?lang=fa' + hash); await bp.waitForTimeout(700);
  must(await bp.evaluate(() => App.tab + ':' + App.save.lastLogic) === 'logic:L2', 'a fresh page load with the link opens L2');
  // 3. receiver WITHOUT the mission unlocked -> message, stays on the hub, no crash
  const lp = await fresh(hash, null);
  must(await lp.evaluate(() => App.tab) !== 'logic' || await lp.evaluate(() => App.save.lastLogic) !== 'L2', 'locked mission is not opened');
  must(/باز|بازش/.test(await lp.evaluate(() => document.body.innerText)), 'locked message shown');
  // 4. damaged link -> message, no crash
  const dp = await fresh('#c=CFC1.garbage.zz', null);
  must(/خراب|ناقص/.test(await dp.evaluate(() => document.body.innerText)), 'damaged-link message shown');
  console.log(errs.length ? errs.join('\n') : 'sharelink ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
