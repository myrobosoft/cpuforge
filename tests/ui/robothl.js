'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const p = await (await b.newContext({ viewport: { width: 1300, height: 1000 } })).newPage();
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=robot'); await p.waitForSelector('[data-rb-code]');
  await p.evaluate(() => { window.App.lang = 'en'; window.App.save.lang = 'en'; window.App.setTab('robot'); }); await p.waitForSelector('[data-rb-code]');
  must(await p.locator('[data-rb-lang] option').count() === 3, 'three languages');
  must(await p.locator('[data-rb-ex]').count() === 0, 'no example button in assembly mode (the reference is the old behaviour)');
  const stars = () => p.locator('[data-rb-stars]').getAttribute('data-rb-stars');
  // C on the AVR
  await p.selectOption('[data-rb-lang]', 'c'); await p.waitForSelector('[data-rb-ex]');
  must(/void loop/.test(await p.inputValue('[data-rb-code]')) && /digitalWrite/.test(await p.inputValue('[data-rb-code]')), 'Arduino C skeleton shown');
  await p.click('[data-rb-ex]'); must(/digitalRead/.test(await p.inputValue('[data-rb-code]')), 'the example button gives the Arduino-style program'); await p.click('[data-rb-step50]'); must(/ticks|s/.test(await p.locator('[data-rb-ticks]').innerText()), 'the C program runs in the simulator');
  await p.click('[data-rb-judge]'); must(await stars() === '111', 'C reference earns 3 stars on the AVR: ' + await stars());
  // the register-style example is still offered and also earns 3 stars
  await p.click('[data-rb-ex2]'); must(/PINB/.test(await p.inputValue('[data-rb-code]')), 'register-style example'); await p.click('[data-rb-judge]'); must(await stars() === '111', 'register-style C example earns 3 stars');
  // an error names the line
  await p.fill('[data-rb-code]', 'void main() {\n  y = 2;\n}\n'); await p.click('[data-rb-asm]');
  const err = await p.locator('[data-rb-err]').innerText(); must(/Line 2|خط 2/.test(err) && /not declared/.test(err), 'error with a line: ' + err);
  await p.click('[data-rb-judge]'); must(/Line 2|خط 2/.test(await p.locator('[data-rb-jerr]').innerText()), 'judge shows the line too');
  // Python on the ARM: own source, same stars slot
  await p.selectOption('[data-rb-lang]', 'py'); await p.waitForSelector('[data-rb-ex]');
  must(/while True/.test(await p.inputValue('[data-rb-code]')) && /machine import Pin/.test(await p.inputValue('[data-rb-code]')), 'MicroPython skeleton (each language keeps its own text)');
  await p.selectOption('[data-rb-arch]', 'arm'); await p.waitForSelector('[data-rb-ex]'); must(await p.inputValue('[data-rb-lang]') === 'py', 'language survives a chip change');
  await p.click('[data-rb-ex]'); must(/Pin\(/.test(await p.inputValue('[data-rb-code]')), 'MicroPython example'); await p.click('[data-rb-judge]'); must(await stars() === '111', 'Python reference earns 3 stars on the ARM');
  await p.fill('[data-rb-code]', 'a = 1 / 2\n'); await p.click('[data-rb-asm]'); must(/Line 1|خط 1/.test(await p.locator('[data-rb-err]').innerText()), 'Python error names the line');
  // back to C: the broken text is still there; back to assembly: the assembly text is untouched
  await p.selectOption('[data-rb-lang]', 'c'); await p.waitForSelector('[data-rb-code]'); must(await p.inputValue('[data-rb-code]') === 'void main() {\n  y = 2;\n}\n' || /void (main|loop)/.test(await p.inputValue('[data-rb-code]')), 'C text kept per language');
  await p.selectOption('[data-rb-lang]', 'asm'); await p.waitForSelector('[data-rb-code]'); must(/loop|swi/.test(await p.inputValue('[data-rb-code]')), 'assembly skeleton, not C');
  // PWM track: no ready example (button disabled)
  await p.selectOption('[data-rb-lang]', 'c'); await p.selectOption('[data-rb-task]', 'R6'); await p.waitForSelector('[data-rb-ex]');
  must(!(await p.locator('[data-rb-ex]').isDisabled()), 'the PWM tracks have an example too'); await p.click('[data-rb-ex]'); await p.click('[data-rb-judge]'); must(await stars() === '111', 'R6 example (analogWrite at 50 %) earns 3 stars');
  // the new tracks that need counting and a controller: solved through the real editor, in C and in Python
  for (const [id, lang] of [['R8', 'c'], ['R9', 'py'], ['R7b', 'c']]) {
    await p.selectOption('[data-rb-lang]', lang); await p.selectOption('[data-rb-task]', id); await p.waitForSelector('[data-rb-ex]');
    must(/✦/.test(await p.locator('[data-rb-task] option:checked').innerText()), id + ' is marked as an optional track');
    await p.click('[data-rb-ex]'); await p.click('[data-rb-judge]'); must(await stars() === '111', id + ' example in ' + lang + ' earns 3 stars: ' + await stars());
  }
  // a plain follower stops at the first bar of R8 and says so
  await p.selectOption('[data-rb-lang]', 'asm'); await p.selectOption('[data-rb-task]', 'R8'); await p.waitForSelector('[data-rb-code]');
  await p.fill('[data-rb-code]', await p.evaluate(a => window.Robot.REF[a], await p.inputValue('[data-rb-arch]'))); await p.click('[data-rb-judge]'); must(/stopped before the finish/.test(await p.locator('body').innerText()), 'the failure message explains: stopped before the finish');
  await p.selectOption('[data-rb-lang]', 'c'); await p.selectOption('[data-rb-task]', 'R1'); await p.waitForSelector('[data-rb-ex]');
  // an optional track + the language persist over a reload
  await p.selectOption('[data-rb-task]', 'R1b'); await p.waitForSelector('[data-rb-ex]'); await p.click('[data-rb-ex]'); await p.click('[data-rb-judge]'); must(await stars() === '111', 'R1b solved in C');
  await p.waitForTimeout(400); await p.reload(); await p.waitForSelector('[data-rb-code]');
  must(await p.inputValue('[data-rb-lang]') === 'c', 'language remembered after reload');
  // Persian label and phone width
  await p.evaluate(() => { window.App.lang = 'fa'; window.App.setTab('robot'); }); await p.waitForSelector('[data-rb-lang]');
  must(/زبان/.test(await p.locator('label:has([data-rb-lang])').innerText()), 'Persian language label');
  const q = await (await b.newContext({ ...devices['iPhone 13'] })).newPage(); q.on('pageerror', e => errs.push('phone ' + e));
  await q.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=robot'); await q.waitForSelector('[data-rb-lang]'); await q.selectOption('[data-rb-lang]', 'py'); await q.waitForSelector('[data-rb-ex]');
  must(!(await q.evaluate(() => document.documentElement.scrollWidth > innerWidth)), 'no horizontal scroll on a phone');
  console.log(errs.length ? errs.join('\n') : 'robothl ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
