'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [];
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const p = await (await b.newContext({ viewport: { width: 1300, height: 1000 } })).newPage();
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=mach'); await p.waitForSelector('[data-mc-code]');
  await p.evaluate(() => { window.App.lang = 'en'; window.App.save.lang = 'en'; window.App.setTab('mach'); }); await p.waitForSelector('[data-mc-code]');
  const opts = await p.$$eval('[data-mc-lang] option', o => o.map(x => x.value)); must(opts.join() === 'asm,c,py', 'language options: ' + opts);
  await p.selectOption('[data-mc-lang]', 'py'); await p.waitForSelector('[data-mc-cex]');
  must((await p.inputValue('[data-mc-code]')).includes('read()'), 'Python skeleton appears');
  await p.click('[data-mc-cex]'); must((await p.inputValue('[data-mc-code]')).includes('while n:'), 'the Python example loads (task 1)');
  await p.click('[data-mc-asm]'); must(await p.locator('[data-mc-err]').count() === 0, 'Python compiles + assembles');
  must(await p.locator('[data-mc-gen]').count() === 1, 'generated assembly is shown');
  must(/Python/.test(await p.locator('[data-mc-gen] summary').innerText()), 'the panel says Python, not C');
  must((await p.locator('[data-mc-gen] pre').innerText()).includes('; 4:'), 'Python lines are comments in the generated assembly');
  const vars = await p.locator('[data-mc-vars]').innerText(); must(/sum\s*→\s*r\d+/.test(vars) && /n\s*→\s*r\d+/.test(vars), 'variable placement shown: ' + vars);
  await p.click('[data-mc-run]'); must(await p.locator('[data-mc-out]').getAttribute('data-mc-out') === '210', 'sum 1..20 = 210 from Python');
  await p.click('[data-mc-judge]'); const st = await p.locator('[data-mc-stars]').getAttribute('data-mc-stars'); must(st && st[0] === '1', 'the Python solution is correct (star 1): ' + st);
  // errors: line number, translated message, and the judge reports it
  await p.fill('[data-mc-code]', 'a = read()\nb = a / 2\nwrite(b)\n'); await p.click('[data-mc-asm]');
  const em = await p.locator('[data-mc-err]').innerText(); must(/Line 2|خط 2/.test(em) && /\/\//.test(em) && /Python/.test(em), 'error with line + hint: ' + em);
  await p.click('[data-mc-judge]'); must(await p.locator('[data-mc-jerr]').count() === 1, 'the judge reports the Python error');
  // persistence: language + source survive a reload and the C source is kept apart
  await p.fill('[data-mc-code]', 'write(read() + 1)\n'); await p.waitForTimeout(700); await p.reload(); await p.waitForSelector('[data-mc-code]');
  must(await p.inputValue('[data-mc-lang]') === 'py' && (await p.inputValue('[data-mc-code]')).includes('read() + 1'), 'Python mode + source persist');
  await p.selectOption('[data-mc-lang]', 'c'); await p.waitForSelector('[data-mc-cex]');
  must(!(await p.inputValue('[data-mc-code]')).includes('read()'), 'C has its own source');
  // ARM
  await p.selectOption('[data-mc-lang]', 'py'); await p.selectOption('[data-mc-arch]', 'arm'); await p.waitForSelector('[data-mc-code]');
  must(await p.inputValue('[data-mc-lang]') === 'py', 'the language stays Python when the chip changes');
  await p.click('[data-mc-cex]'); await p.click('[data-mc-asm]'); must(await p.locator('[data-mc-err]').count() === 0, 'Python compiles for the ARM');
  must((await p.locator('[data-mc-gen] pre').innerText()).includes('swi 2'), 'read() became swi 2');
  await p.click('[data-mc-run]'); must(await p.locator('[data-mc-out]').getAttribute('data-mc-out') === '210', 'sum 1..20 = 210 from Python on the ARM');
  await p.click('[data-mc-judge]'); const st2 = await p.locator('[data-mc-stars]').getAttribute('data-mc-stars'); must(st2 && st2[0] === '1', 'correct on the ARM: ' + st2);
  // every task's example is solved from the UI on both chips
  for (const arch of ['avr', 'arm']) {
    await p.selectOption('[data-mc-arch]', arch); await p.waitForSelector('[data-mc-code]');
    for (const id of ['M1', 'M2', 'M3', 'M4', 'M5', 'M6']) {
      await p.selectOption('[data-mc-task]', id); await p.waitForSelector('[data-mc-cex]'); await p.click('[data-mc-cex]'); await p.click('[data-mc-judge]');
      const s = await p.locator('[data-mc-stars]').getAttribute('data-mc-stars'); must(s && s[0] === '1', arch + ' ' + id + ' Python example is correct: ' + s);
    }
  }
  // the help page "Python for AVR and ARM" opens from the Python mode and its samples run on both chips
  await p.selectOption('[data-mc-lang]', 'py'); await p.evaluate(() => window.App.help.open()); await p.waitForTimeout(300);
  must(await p.locator('[data-sample="py:sum"]').count() === 1, 'the help opens on the Python page from Python mode');
  for (const id of ['sum', 'func', 'sort', 'wrap']) { await p.click('[data-sample="py:' + id + '"] [data-run]'); const o = await p.$eval('[data-sample="py:' + id + '"] .rout', e => e.textContent); must(o && !/error|خطا/i.test(o) && /AVR/.test(o) && /ARM/.test(o), 'help sample ' + id + ' runs on both chips: ' + o); }
  must(await p.locator('[data-sample="py:wrap"] pre').count() >= 1, 'the generated assembly is shown for a Python sample');
  await p.keyboard.press('Escape'); await p.evaluate(() => { const o = document.querySelector('.modal, .overlay, [data-help-close]'); if (o && o.click) o.click(); });
  // old saves (only the boolean clang) still open in C mode
  await p.evaluate(() => { const m = window.App.save.mach; delete m.lang; m.clang = true; window.App.persist(); }); await p.waitForTimeout(700); await p.reload(); await p.waitForSelector('[data-mc-code]');
  must(await p.inputValue('[data-mc-lang]') === 'c', 'a save from before Python opens in C mode');
  // Persian UI + phone width
  await p.evaluate(() => { window.App.lang = 'fa'; }); await p.selectOption('[data-mc-lang]', 'py'); await p.waitForSelector('[data-mc-cex]');
  must(/پایتون/.test(await p.locator('[data-mc-lang]').evaluate(e => e.parentElement.textContent)), 'Persian label for Python');
  const q = await (await b.newContext({ ...devices['iPhone 13'] })).newPage(); q.on('pageerror', e => errs.push('phone ' + String(e)));
  await q.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=mach'); await q.waitForSelector('[data-mc-code]'); await q.selectOption('[data-mc-lang]', 'py'); await q.waitForSelector('[data-mc-cex]'); await q.click('[data-mc-cex]'); await q.click('[data-mc-asm]');
  must(!(await q.evaluate(() => document.documentElement.scrollWidth > innerWidth)), 'no horizontal scroll on a phone');
  console.log(errs.length ? errs.join('\n') : 'py ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
