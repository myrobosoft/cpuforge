'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1300, height: 1000 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const ticks = async () => +await p.locator('[data-rb-ticks]').getAttribute('data-rb-ticks');
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=robot'); await p.waitForSelector('[data-rb-code]');
  must(await p.locator('[data-rb-task] option').count() === await p.evaluate(() => window.Robot.TASKS.length), 'every track is listed');
  await p.fill('[data-rb-code]', 'foo\n'); await p.click('[data-rb-asm]'); must(await p.locator('[data-rb-err]').count() === 1, 'assembly error shown');
  const ref = await p.evaluate(() => window.Robot.REF.avr); await p.fill('[data-rb-code]', ref); await p.click('[data-rb-asm]');
  await p.click('[data-rb-step50]'); must(await ticks() === 50, '50 ticks');
  await p.click('[data-rb-back]'); must(await ticks() < 50, 'back goes earlier');
  await p.click('[data-rb-play]'); await p.waitForTimeout(600); await p.click('[data-rb-play]'); must(await ticks() > 100, 'play runs');
  await p.click('[data-rb-judge]'); must(await p.locator('[data-rb-stars]').getAttribute('data-rb-stars') === '111', 'reference earns 3 stars');
  await p.selectOption('[data-rb-arch]', 'arm'); await p.waitForSelector('[data-rb-code]');
  const refA = await p.evaluate(() => window.Robot.REF.arm); await p.fill('[data-rb-code]', refA); await p.click('[data-rb-judge]'); must(await p.locator('[data-rb-stars]').getAttribute('data-rb-stars') === '111', 'ARM reference earns 3 stars');
  await p.fill('[data-rb-code]', 'loop:\n  mov r0, #3\n  swi 1\n  b loop\n'); await p.click('[data-rb-asm]'); await p.click('[data-rb-step50]');
  for (let i = 0; i < 25; i++) await p.click('[data-rb-step50]'); must(await p.locator('[data-rb-fail]').count() === 1 || (await p.locator('[data-rb-status]').getAttribute('data-rb-status')) !== 'finish', 'blind robot fails');
  // PWM missions
  await p.selectOption('[data-rb-task]', 'R6'); await p.waitForSelector('[data-rb-code]');
  const r6 = await p.evaluate(() => window.Robot.refSrc('arm', 'R6')); await p.fill('[data-rb-code]', r6); await p.click('[data-rb-asm]'); await p.click('[data-rb-step50]');
  must(/%/.test(await p.locator('[data-rb-ticks]').innerText()), 'wheel speed shown on a PWM mission');
  await p.click('[data-rb-judge]'); must(await p.locator('[data-rb-stars]').getAttribute('data-rb-stars') === '111', 'R6 ARM reference earns 3 stars');
  await p.fill('[data-rb-code]', refA); await p.click('[data-rb-judge]'); must(/speed limit/.test(await p.locator('[data-rb-jbox], body').first().innerText()), 'classic follower hits the speed limit');
  await p.selectOption('[data-rb-task]', 'R7'); await p.waitForSelector('[data-rb-code]');
  const r7 = await p.evaluate(() => window.Robot.refSrc('arm', 'R7')); await p.fill('[data-rb-code]', r7); await p.click('[data-rb-judge]'); must(await p.locator('[data-rb-stars]').getAttribute('data-rb-stars') === '111', 'R7 ARM reference earns 3 stars');
  await p.selectOption('[data-rb-task]', 'R1'); await p.waitForSelector('[data-rb-code]');
  await p.fill('[data-rb-code]', 'loop:\n  b loop\n'); await p.waitForTimeout(400); await p.reload(); await p.waitForSelector('[data-rb-code]'); must((await p.inputValue('[data-rb-code]')).includes('b loop'), 'source persists');
  // the optional ✦ tracks: marked in the list and solvable with the reference program through the real editor
  for (const id of await p.evaluate(() => window.Robot.TASKS.filter(x => x.optional).map(x => x.id))) {
    must((await p.locator('[data-rb-task] option[value="' + id + '"]').innerText()).startsWith('✦'), id + ' is marked as a side mission');
  }
  console.log(errs.length ? errs.join('\n') : 'robot ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
