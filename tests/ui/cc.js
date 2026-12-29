'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1300, height: 1000 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=mach'); await p.waitForSelector('[data-mc-code]');
  must(await p.locator('[data-mc-lang]').count() === 1, 'AVR shows the language switch');
  must((await p.inputValue('[data-mc-code]')).includes('PORTB') && !(await p.inputValue('[data-mc-code]')).includes('void main'), 'assembly skeleton first');
  await p.selectOption('[data-mc-lang]', 'c'); await p.waitForSelector('[data-mc-cex]');
  must((await p.inputValue('[data-mc-code]')).includes('void main'), 'C skeleton appears');
  await p.click('[data-mc-cex]');
  must((await p.inputValue('[data-mc-code]')).includes('while (n)'), 'the C example loads (task 1)');
  await p.click('[data-mc-asm]');
  must(await p.locator('[data-mc-err]').count() === 0, 'C compiles + assembles');
  must(await p.locator('[data-mc-gen]').count() === 1, 'generated assembly is shown');
  const vars = await p.locator('[data-mc-vars]').innerText(); must(/sum\s*→\s*r\d+/.test(vars) && /n\s*→\s*r\d+/.test(vars), 'variable placement shown: ' + vars);
  must((await p.locator('[data-mc-gen] pre').innerText()).includes('; 5:'), 'C lines are comments in the generated assembly');
  await p.click('[data-mc-step]'); await p.click('[data-mc-back]');
  await p.click('[data-mc-run]'); must(await p.locator('[data-mc-out]').getAttribute('data-mc-out') === '210', 'sum 1..20 = 210 from C');
  await p.click('[data-mc-judge]'); const st = await p.locator('[data-mc-stars]').getAttribute('data-mc-stars'); must(st && st[0] === '1', 'the C solution is correct (star 1): ' + st);
  // error handling
  await p.fill('[data-mc-code]', 'void main() {\n  uint8_t a = PINB;\n  b = a;\n}\n'); await p.click('[data-mc-asm]');
  const em = await p.locator('[data-mc-err]').innerText(); must(/Line 3|خط 3/.test(em) && /b/.test(em), 'error with the line number: ' + em);
  await p.click('[data-mc-judge]'); must(await p.locator('[data-mc-jerr]').count() === 1, 'judge reports the compile error');
  // persistence: language + C source survive a reload; assembly source is kept apart
  await p.fill('[data-mc-code]', 'void main() { PORTB = PINB + 1; }\n'); await p.waitForTimeout(700); await p.reload(); await p.waitForSelector('[data-mc-code]');
  must(await p.inputValue('[data-mc-lang]') === 'c' && (await p.inputValue('[data-mc-code]')).includes('PINB + 1'), 'C mode + source persist');
  await p.selectOption('[data-mc-lang]', 'asm'); await p.waitForSelector('[data-mc-code]');
  must(!(await p.inputValue('[data-mc-code]')).includes('void main') && await p.locator('[data-mc-gen]').count() === 0, 'back to assembly: its own source, no generated panel');
  await p.selectOption('[data-mc-arch]', 'arm'); await p.waitForSelector('[data-mc-code]');
  must(await p.locator('[data-mc-lang]').count() === 1, 'ARM has the language switch too');
  await p.selectOption('[data-mc-lang]', 'c'); await p.waitForSelector('[data-mc-cex]'); await p.click('[data-mc-cex]'); await p.click('[data-mc-asm]');
  must(await p.locator('[data-mc-err]').count() === 0, 'C compiles + assembles for the ARM');
  must(/sum\s*→\s*r(4|5|6|7|8|9|10)\b/.test(await p.locator('[data-mc-vars]').innerText()), 'ARM variables sit in r4..r10');
  must((await p.locator('[data-mc-gen] pre').innerText()).includes('swi 2'), 'PINB became swi 2');
  await p.click('[data-mc-run]'); must(await p.locator('[data-mc-out]').getAttribute('data-mc-out') === '210', 'sum 1..20 = 210 from C on the ARM');
  await p.click('[data-mc-judge]'); const st2 = await p.locator('[data-mc-stars]').getAttribute('data-mc-stars'); must(st2 && st2[0] === '1', 'the C solution is correct on the ARM: ' + st2);
  await p.fill('[data-mc-code]', 'void main() { PORTB = 1; PORTB |= 4; }\n'); await p.click('[data-mc-asm]');
  must(/PORTB/.test(await p.locator('[data-mc-err]').innerText()), 'ARM: reading PORTB back is reported');
  await p.selectOption('[data-mc-lang]', 'asm'); await p.waitForSelector('[data-mc-code]');
  // the help page "C for AVR" opens from the C mode and its samples run (with the generated assembly)
  await p.evaluate(() => window.App.help.open('cavr')); await p.waitForTimeout(250);
  must(await p.locator('[data-sample="cavr:sum"]').count() === 1, 'the C help page lists its samples');
  for (const id of ['sum', 'func', 'sort', 'wrap']) { await p.click('[data-sample="cavr:' + id + '"] [data-run]'); const o = await p.$eval('[data-sample="cavr:' + id + '"] .rout', e => e.textContent); must(o && !/Error|خطا/.test(o), 'C sample ' + id + ' runs: ' + o); }
  must((await p.$eval('[data-sample="cavr:sum"] .rout', e => e.textContent)).includes('55'), 'sum sample prints 55');
  must(await p.locator('[data-sample="cavr:sum"] .rout details').count() === 2, 'the generated assembly (AVR and ARM) can be opened');
  await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  // mobile: no horizontal scroll in C mode
  await p.selectOption('[data-mc-arch]', 'avr'); await p.waitForSelector('[data-mc-lang]'); await p.selectOption('[data-mc-lang]', 'c'); await p.click('[data-mc-cex]'); await p.click('[data-mc-asm]');
  await p.setViewportSize({ width: 390, height: 800 }); await p.waitForTimeout(250);
  must(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no horizontal scroll on a phone in C mode');
  await p.keyboard.press('Escape'); await p.evaluate(() => window.App.help.open()); await p.waitForTimeout(200);
  must(await p.locator('[data-sample="cavr:sum"]').count() === 1, 'the help button opens the C page while the Machines tab is in C mode');
  console.log(errs.length ? errs.join('\n') : 'cc ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
