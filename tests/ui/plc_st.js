'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1300, height: 1000 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=plc'); await p.waitForSelector('[data-pl-code]');
  await p.selectOption('[data-pl-lang]', 'st'); await p.waitForSelector('[data-pl-code]');
  must((await p.inputValue('[data-pl-code]')).startsWith('(*'), 'ST stub comment');
  await p.fill('[data-pl-code]', 'Q0 := I0 AND;\n'); await p.click('[data-pl-asm]'); must(await p.locator('[data-pl-err]').count() === 1, 'ST error shown');
  await p.fill('[data-pl-code]', 'Q0 := (I0 OR Q0) AND NOT I1;\n'); await p.click('[data-pl-asm]'); must(await p.locator('[data-pl-err]').count() === 0, 'ST compiles');
  must(await p.locator('[data-pl-stline]').count() === 1, 'ST listing drawn');
  await p.click('[data-pl-in="0"]'); await p.click('[data-pl-scan]');
  must(await p.locator('[data-pl-q]').first().getAttribute('data-pl-q') === '0:1', 'Q0 on after start');
  must((await p.locator('[data-pl-stline]').first().getAttribute('data-pl-stline')) === '1:1', 'executed line highlighted');
  await p.click('[data-pl-in="0"]'); await p.click('[data-pl-scan]'); must(await p.locator('[data-pl-q]').first().getAttribute('data-pl-q') === '0:1', 'seal-in holds');
  await p.click('[data-pl-judge]'); must(await p.locator('[data-pl-stars]').getAttribute('data-pl-stars') === '111', 'P1 in ST earns 3 stars');
  // timer mission in ST
  const refs = await p.evaluate(() => Object.fromEntries(window.Plc.TASKS.map(t => [t.id, t.stRef])));
  await p.selectOption('[data-pl-task]', 'P3'); await p.waitForSelector('[data-pl-code]');
  await p.fill('[data-pl-code]', refs.P3); await p.click('[data-pl-judge]'); must(await p.locator('[data-pl-stars]').getAttribute('data-pl-stars') === '111', 'P3 in ST earns 3 stars');
  await p.click('[data-pl-asm]'); await p.click('[data-pl-in="0"]'); for (let i = 0; i < 3; i++) await p.click('[data-pl-scan]');
  must((await p.locator('[data-pl-watch]').getAttribute('data-pl-watch')).includes('T0='), 'watch shows the running timer');
  must((await p.locator('[data-pl-stline^="3:"]').getAttribute('data-pl-stline')) === '3:0', 'an IF whose condition is false is not highlighted');
  // the plant mission in ST
  await p.selectOption('[data-pl-task]', 'P7'); await p.waitForSelector('[data-pl-code]');
  await p.fill('[data-pl-code]', refs.P7); await p.click('[data-pl-judge]'); must(await p.locator('[data-pl-stars]').getAttribute('data-pl-stars') === '111', 'P7 elevator in ST earns 3 stars');
  // analog mission (Structured Text only)
  await p.selectOption('[data-pl-task]', 'P8'); await p.waitForSelector('[data-pl-code]');
  must(await p.locator('[data-pl-lang]').isDisabled(), 'language locked to ST on the analog mission');
  await p.fill('[data-pl-code]', refs.P8); await p.click('[data-pl-asm]'); await p.click('[data-pl-replay]'); for (let i = 0; i < 12; i++) await p.click('[data-pl-scan]');
  const an = (await p.locator('[data-pl-analog]').getAttribute('data-pl-analog')).split(':').map(Number);
  must(an[0] > 20 && an[1] > 0, 'level rising, valve open: ' + an);
  await p.click('[data-pl-judge]'); must(await p.locator('[data-pl-stars]').getAttribute('data-pl-stars') === '111', 'P8 earns 3 stars');
  await p.fill('[data-pl-code]', 'IF AI0 < 49 THEN AQ0 := 100; ELSE AQ0 := 0; END_IF;'); await p.click('[data-pl-judge]'); must(await p.locator('[data-pl-stars]').getAttribute('data-pl-stars') === '100', 'on/off valve gets one star');
  await p.selectOption('[data-pl-task]', 'P7'); await p.waitForSelector('[data-pl-code]');
  // ladder source is separate and the language persists
  await p.waitForTimeout(500); await p.reload(); await p.waitForSelector('[data-pl-code]');
  must(await p.inputValue('[data-pl-lang]') === 'st' && (await p.inputValue('[data-pl-code]')).includes('TON(T0, 8'), 'ST source and language persist');
  await p.selectOption('[data-pl-lang]', 'ld'); await p.waitForSelector('[data-pl-code]'); must(!(await p.inputValue('[data-pl-code]')).includes('TON(T0, 8'), 'ladder source separate');
  must(!/undefined|NaN/.test(await p.innerText('body')), 'no undefined');
  console.log(errs.length ? errs.join('\n') : 'plc st ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
