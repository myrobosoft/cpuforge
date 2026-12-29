'use strict';
// line numbers beside code boxes, and errors listed one per row in the reader's language with a jump to the line
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  for (const lang of ['fa', 'en']) {
    const p = await (await b.newContext({ viewport: { width: 360, height: 760 }, isMobile: true, hasTouch: true })).newPage();
    p.on('pageerror', e => errs.push(String(e)));
    await p.goto('file://' + ROOT + '/dist/index.html?lang=' + lang); await p.waitForSelector('[data-menu-grid]');
    await p.evaluate(() => { App.save.seen = true; App.save.unlockAll = true; App.save.tourSeen = new Proxy({}, { get: () => true }); App.persist(); });
    for (const [tab, code] of [['mach', '[data-mc-code]'], ['plc', '[data-pl-code]'], ['robot', '[data-rb-code]'], ['chip8', '[data-c8-code]'], ['console', '[data-cn-interp]']]) {
      await p.evaluate(x => App.setTab(x), tab); await p.waitForTimeout(250);
      const g = await p.$eval(code, t => { const n = t.parentElement.querySelector('.lnums'); return n && { rows: n.firstChild.children.length, lines: t.value.split('\n').length, h: n.offsetHeight - t.offsetHeight, gutterTop: n.firstChild.children[0].getBoundingClientRect().top - t.getBoundingClientRect().top }; });
      must(g && g.rows === g.lines && Math.abs(g.h) <= 2 && g.gutterTop >= 0 && g.gutterTop < 16, lang + ' ' + tab + ': numbers match the code ' + JSON.stringify(g));
    }
    await p.evaluate(() => App.setTab('mach')); await p.waitForTimeout(250);
    await p.fill('[data-mc-code]', 'nop\n'.repeat(30) + 'foo r1\nldi r1, 5');
    must(await p.$eval('[data-mc-code]', t => t.parentElement.querySelectorAll('.lnums > div > div').length) === 32, lang + ': numbers follow typing');
    await p.click('[data-mc-judge]'); await p.waitForSelector('[data-mc-jerr]');
    const box = await p.$eval('[data-mc-jerr]', e => ({ rows: e.querySelectorAll('.errrow').length, text: e.textContent }));
    must(box.rows === 2 && box.text.includes('foo r1') && (lang === 'fa' ? /ناشناخته/.test(box.text) && /خط 31/.test(box.text) : /Line 31/.test(box.text)), lang + ': one row per error ' + JSON.stringify(box));
    must(await p.$$eval('.lnums .bad', x => x.map(e => e.textContent).join()) === '31,32', lang + ': the wrong lines are marked');
    await p.click('[data-mc-jerr] [data-err-line="31"]');
    must(await p.$eval('[data-mc-code]', t => t.value.slice(t.selectionStart, t.selectionEnd)) === 'foo r1', lang + ': tapping the error selects its line');
    must(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), lang + ': fits the phone');
  }
  console.log(errs.length ? errs.join('\n') : 'editor ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
