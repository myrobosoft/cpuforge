'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1300, height: 1000 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const q0 = () => p.locator('[data-pl-q]').first().getAttribute('data-pl-q');
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=plc'); await p.waitForSelector('[data-pl-code]');
  must(await p.locator('[data-pl-task] option').count() === await p.evaluate(() => window.Plc.TASKS.length), 'every mission is listed (including the ✦ side missions)');
  await p.fill('[data-pl-code]', 'Q0 = I0 &\n'); await p.click('[data-pl-asm]'); must(await p.locator('[data-pl-err]').count() === 1, 'compile error shown');
  await p.fill('[data-pl-code]', 'Q0 = (I0 | Q0) & !I1\n'); await p.click('[data-pl-asm]'); must(await p.locator('[data-pl-err]').count() === 0, 'compiles');
  must(await p.locator('[data-pl-rung]').count() === 1, 'ladder drawn');
  await p.click('[data-pl-in="0"]'); await p.click('[data-pl-scan]'); must(await q0() === '0:1', 'start turns motor on');
  await p.click('[data-pl-in="0"]'); await p.click('[data-pl-scan]'); must(await q0() === '0:1', 'seal-in keeps motor on');
  await p.click('[data-pl-in="1"]'); await p.click('[data-pl-scan]'); must(await q0() === '0:0', 'stop turns it off');
  await p.click('[data-pl-back]'); must(await q0() === '0:1', 'back restores');
  await p.click('[data-pl-judge]'); must(await p.locator('[data-pl-stars]').getAttribute('data-pl-stars') === '111', 'three stars');
  await p.fill('[data-pl-code]', 'Q0 = I0\n'); await p.click('[data-pl-judge]'); must((await p.locator('[data-pl-stars]').getAttribute('data-pl-stars'))[0] === '0' || await p.locator('[data-pl-stars]').count() === 1, 'wrong program judged');
  await p.selectOption('[data-pl-task]', 'P3'); await p.waitForSelector('[data-pl-code]');
  await p.fill('[data-pl-code]', 'SET M0 = I0 & !M0 & !M1 & !M2\nTON T0, 30 = M0\nQ2 = M0\n'); await p.click('[data-pl-asm]'); await p.click('[data-pl-replay]');
  await p.click('[data-pl-play]'); await p.waitForTimeout(700); await p.click('[data-pl-play]');
  must(+await p.locator('[data-pl-scans]').getAttribute('data-pl-scans') > 3, 'replay runs scans');
  await p.fill('[data-pl-code]', 'Q0 = M1\n'); await p.waitForTimeout(400); await p.reload(); await p.waitForSelector('[data-pl-code]');
  must((await p.inputValue('[data-pl-code]')).includes('Q0 = M1'), 'source persists');
  // closed-loop mission: run the elevator scenario with the reference-like program
  await p.selectOption('[data-pl-task]', 'P7'); await p.waitForSelector('[data-pl-code]');
  await p.fill('[data-pl-code]', 'Q0 = 1\n'); await p.click('[data-pl-asm]'); await p.click('[data-pl-replay]'); must(await p.locator('[data-pl-plant]').count() === 1, 'plant view');
  for (let i = 0; i < 25; i++) await p.click('[data-pl-scan]');
  must(await p.locator('[data-pl-fail]').count() === 1, 'plant reports the car leaving the shaft');
  await p.click('[data-pl-judge]'); must((await p.locator('[data-pl-stars]').count()) === 1, 'judged'); must((await p.locator('[data-pl-stars]').getAttribute('data-pl-stars')) === '000', 'bad lift program gets no stars');
  await p.selectOption('[data-pl-task]', 'P6'); await p.waitForSelector('[data-pl-code]');
  await p.fill('[data-pl-code]', 'Q0 = (!I0 | Q0) & !I1 & !Q1\nTON T0, 50 = Q0\nSET Q1 = T0\nRST Q1 = I2\n'); await p.click('[data-pl-judge]');
  must((await p.locator('[data-pl-stars]').getAttribute('data-pl-stars')) === '111', 'tank reference gets 3 stars');
  // the optional ✦ missions: marked in the list, and each reference solution earns three stars through the real editor
  for (const t of await p.evaluate(() => window.Plc.TASKS.filter(x => x.optional).map(x => ({ id: x.id, ref: x.ref })))) {
    must((await p.locator('[data-pl-task] option[value="' + t.id + '"]').innerText()).startsWith('✦'), t.id + ' is marked as a side mission');
    await p.selectOption('[data-pl-task]', t.id); await p.waitForSelector('[data-pl-code]');
    await p.fill('[data-pl-code]', t.ref); await p.click('[data-pl-judge]');
    must((await p.locator('[data-pl-stars]').getAttribute('data-pl-stars')) === '111', t.id + ' reference gets 3 stars in the UI');
  }
  console.log(errs.length ? errs.join('\n') : 'plc ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
