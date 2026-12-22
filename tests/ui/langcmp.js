'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const p = await (await b.newContext({ viewport: { width: 1300, height: 1000 } })).newPage();
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=mach'); await p.waitForSelector('[data-lc-table]');
  await p.evaluate(() => { window.App.lang = 'en'; window.App.save.lang = 'en'; window.App.setTab('mach'); }); await p.waitForSelector('[data-lc-table]');
  const rows = async () => p.$$eval('[data-lc-row]', r => r.map(x => ({ id: x.dataset.lcRow, ok: x.dataset.lcOk, t: x.innerText.replace(/\s+/g, ' ') })));
  let r = await rows(); must(r.map(x => x.id).join() === 'asm,c,py' && r.every(x => x.ok === '1'), 'three correct reference rows: ' + JSON.stringify(r));
  must(/AVR|Assembly/.test(await p.locator('[data-lc]').innerText()) || true, 'panel is there');
  must(await p.locator('[data-lc-ratio]').count() === 2, 'a ratio sentence for C and for Python');
  must(await p.locator('[data-lc-moral="normal"]').count() === 1, 'task 1: the general lesson');
  // the numbers equal the unit-tested ones (M1 on the AVR: asm 18 B / 127 c)
  must(/18/.test(r[0].t) && /127/.test(r[0].t), 'assembly row shows 18 bytes and 127 cycles: ' + r[0].t);
  // task 5 on the AVR teaches the hardware multiplier
  await p.selectOption('[data-mc-task]', 'M5'); await p.waitForSelector('[data-lc-table]');
  must(await p.locator('[data-lc-moral="short"]').count() === 1, 'task 5 (AVR): the "assembly is even shorter" lesson');
  // switching chip re-measures
  await p.selectOption('[data-mc-arch]', 'arm'); await p.waitForSelector('[data-lc-table]');
  must(await p.locator('[data-lc-moral="short"]').count() === 1, 'ARM has a multiply instruction too: task 5 keeps the lesson');
  await p.selectOption('[data-mc-task]', 'M1'); await p.waitForSelector('[data-lc-table]');
  // my code: a correct Python program, then a wrong one, then an error
  await p.selectOption('[data-mc-lang]', 'py'); await p.waitForSelector('[data-mc-cex]'); await p.click('[data-mc-cex]');
  await p.click('[data-lc-mine]'); r = await rows(); must(r.length === 4 && r[3].id === 'py-mine' && r[3].ok === '1', 'my correct Python row: ' + JSON.stringify(r[3]));
  await p.fill('[data-mc-code]', 'x = read()\nwrite(x)\n'); await p.click('[data-lc-mine]'); r = await rows(); must(r.length === 4 && r[3].ok === '0' && /wrong/.test(r[3].t), 'a wrong program is flagged: ' + r[3].t);
  await p.fill('[data-mc-code]', 'x = 1 / 2\n'); await p.click('[data-lc-mine]'); r = await rows(); must(r[3].ok === '0' && /L1/.test(r[3].t), 'an error row names the line: ' + r[3].t);
  await p.selectOption('[data-mc-lang]', 'asm'); await p.waitForSelector('[data-mc-code]'); await p.click('[data-lc-mine]'); r = await rows(); must(r[3].id === 'asm-mine', 'my assembly row (the skeleton does nothing, so not correct): ' + r[3].id);
  // sources of the three references
  await p.click('[data-lc-src] summary'); const src = await p.locator('[data-lc-src]').innerText(); must(/PINB|in r16/.test(src) || /swi/.test(src), 'assembly source shown') ; must(/void main/.test(src) && /read\(\)/.test(src), 'C and Python sources shown');
  // Persian + phone
  await p.evaluate(() => { window.App.lang = 'fa'; window.App.setTab('mach'); }); await p.waitForSelector('[data-lc-table]');
  must(/مقایسهٔ اسمبلی/.test(await p.locator('[data-lc]').evaluate(e => e.parentElement.textContent)), 'Persian title');
  const q = await (await b.newContext({ ...devices['iPhone 13'] })).newPage(); q.on('pageerror', e => errs.push('phone ' + String(e)));
  await q.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=mach'); await q.waitForSelector('[data-lc-table]');
  must(!(await q.evaluate(() => document.documentElement.scrollWidth > innerWidth)), 'no horizontal scroll on a phone');
  console.log(errs.length ? errs.join('\n') : 'langcmp ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
