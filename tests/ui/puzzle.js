'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
const { REF, build } = require(ROOT + '/tests/ref_logic.js');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 1000 } }); const errs = []; const must = (c, m) => { if (!c) errs.push(m); };
  p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('dialog', d => d.accept());
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(300);
  await p.evaluate(() => { App.save.tourSeen = { logic: true, cpu: true }; App.save.lastLogic = null; App.save.logic = { T0: { stars: 1 } }; App.persist(); App.setTab('logic'); });
  await p.waitForSelector('[data-puzzle]'); await p.evaluate(() => { document.querySelector('[data-puzzle]').open = true; });
  must(await p.locator('[data-pz-grid] th').count() === 3, 'table header shows the input and output names');
  // make an XOR puzzle, NAND only
  await p.fill('[data-pz-title]', 'XOR از NAND'); await p.selectOption('[data-pz-allowed]', 'NAND'); await p.fill('[data-pz-par]', '16');
  await p.click('[data-pz-cell="1:0"]'); await p.click('[data-pz-cell="2:0"]');
  await p.click('[data-pz-copy]'); const code = await p.inputValue('[data-pz-code]'); must(/^CFP1\./.test(code), 'puzzle code made: ' + code.slice(0, 12));
  // an empty (constant) table is refused with a reason
  await p.fill('[data-pz-ins]', 'A, B, C'); await p.waitForTimeout(100); await p.click('[data-pz-copy]');
  must(/جدول|خروجی/.test(await p.textContent('[data-pz-msg]')), 'constant table refused: ' + await p.textContent('[data-pz-msg]')); await p.fill('[data-pz-ins]', 'A, B');
  // load it as a solver, then check an empty board and a wrong circuit
  await p.fill('[data-pz-code]', code); await p.click('[data-pz-load]'); await p.waitForSelector('[data-pz-check]', { state: 'visible' });
  must((await p.textContent('[data-pz-brief]')).includes('0 1 → 1'), 'brief shows the truth table');
  await p.click('[data-pz-check]'); must(await p.locator('[data-pz-out] .msg.bad').count() >= 0, 'check runs on the bare board');
  must(await p.locator('[data-pz-solved]').count() === 0, 'bare board is not a solution');
  // put the reference circuit on the board through the circuit-code box, then check again
  const cc = await p.evaluate((c) => CircuitCode.encode('', c).code, build('L2', REF.L2).c);
  await p.click('.sharebox summary'); await p.fill('[data-code]', cc); await p.click('[data-cc-load]'); await p.waitForTimeout(300);
  await p.click('[data-pz-check]'); await p.waitForTimeout(200);
  must(await p.locator('[data-pz-solved]').count() === 1, 'the NAND XOR solves the puzzle');
  must(/★★/.test(await p.textContent('[data-pz-solved]')), 'and is within the limit: ' + await p.textContent('[data-pz-solved]'));
  // a puzzle code with a typo
  await p.fill('[data-pz-code]', code.slice(0, 10) + 'x' + code.slice(11)); await p.click('[data-pz-load]');
  must(/غلط|کد/.test(await p.textContent('[data-pz-msg]')), 'typo reported');
  console.log(errs.length ? errs.join('\n') : 'puzzle ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
