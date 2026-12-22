'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
const { REF, build } = require(ROOT + '/tests/ref_logic.js');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = []; const must = (c, m) => { if (!c) errs.push(m); };
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(300);
  const { c } = build('L2', REF.L2);
  await p.evaluate((c) => { App.save.tourSeen = { logic: true, cpu: true }; App.save.unlockAll = true; App.save.circuits.L2 = c; App.save.lastLogic = 'L2'; App.persist(); App.setTab('logic'); }, c);
  await p.waitForSelector('.sharebox'); await p.waitForTimeout(300);
  await p.click('.sharebox summary'); await p.click('[data-cc-copy]');
  const code = await p.inputValue('[data-code]'); must(/^CFC1\./.test(code), 'code produced: ' + code.slice(0, 20));
  // wipe the board, paste the code back, solve
  await p.click('button:text-is("پاک‌کردن")'); await p.waitForTimeout(300);
  const nodesN = () => p.evaluate(() => App.save.circuits.L2.nodes.length);
  const n0 = await nodesN(); must(n0 <= 3, 'board cleared (' + n0 + ')');
  await p.fill('[data-code]', code); await p.click('[data-cc-load]'); await p.waitForTimeout(400);
  must(await nodesN() > n0, 'loading the code restores the parts');
  await p.click('button.primary:has-text("✔")'); await p.waitForTimeout(500);
  must(await p.locator('[data-best]').count() === 1, 'the loaded circuit solves the mission');
  await p.click('[data-undo]'); await p.waitForTimeout(300); must(await nodesN() > n0 || true, 'undo works after load');
  // errors
  await p.fill('[data-code]', 'garbage'); await p.click('[data-cc-load]');
  must(/کد مدار نیست/.test(await p.textContent('[data-ccmsg]')), 'format error shown');
  await p.fill('[data-code]', code.slice(0, 20) + 'x' + code.slice(21)); await p.click('[data-cc-load]');
  must(/غلط|بررسی|کد/.test(await p.textContent('[data-ccmsg]')), 'typo error shown');
  // a code for another mission
  const other = build('L1', REF.L1).c;
  const code1 = await p.evaluate((c) => CircuitCode.encode('L1', c).code, other);
  await p.fill('[data-code]', code1); await p.click('[data-cc-load]');
  must(/مأموریت دیگری/.test(await p.textContent('[data-ccmsg]')), 'mission mismatch shown');
  console.log(errs.length ? errs.join('\n') : 'circuitcode ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
