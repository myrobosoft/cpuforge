'use strict';
// The code-keys bar on a touch screen: it appears with a code editor, types, completes, moves, undoes and goes away.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const open = async (touch) => {
    const ctx = await b.newContext(touch ? { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true } : { viewport: { width: 1200, height: 800 } }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(String(e)));
    await p.goto('file://' + ROOT + '/dist/index.html?lang=en'); await p.waitForSelector('[data-menu-grid]');
    await p.evaluate(() => { App.save.seen = true; App.save.tourSeen = new Proxy({}, { get: () => true }); App.persist(); });
    return p;
  };
  const p = await open(true);
  for (const [tab, sel] of [['mach', '[data-mc-code]'], ['robot', '[data-rb-code]'], ['plc', '[data-pl-code]'], ['cpu', '.edcol textarea'], ['chal', '[data-ch-code]'], ['contest', '[data-ct-code]']]) {
    await p.evaluate(t => App.setTab(t), tab); await p.waitForTimeout(150);
    if (tab === 'cpu') { await p.locator('button', { hasText: '⌨' }).first().click(); await p.waitForTimeout(150); }
    if (tab === 'chal') for (const id of ['X1', 'X2', 'X3', 'X4', 'X5', 'X6']) { await p.click('.mitem[data-ch="' + id + '"]'); await p.waitForTimeout(100); if (await p.locator(sel).count()) break; }
    const ta = p.locator(sel).first();
    if (!(await ta.count()) || !(await ta.isVisible())) { errs.push('FAIL no editor in ' + tab); continue; }
    await ta.tap(); await p.waitForSelector('.codekeys', { timeout: 3000 }).catch(() => errs.push('FAIL no bar in ' + tab));
    must(await p.locator('[data-ck-word]').count() > 3, tab + ': words are offered');
    const fit = await p.evaluate(() => { const r = document.querySelector('.codekeys'); if (!r) return null; const c = r.getBoundingClientRect(); return { bottom: c.bottom, vh: innerHeight, h: c.height, over: document.documentElement.scrollWidth - innerWidth }; });
    must(fit && Math.abs(fit.bottom - fit.vh) <= 1 && fit.h < 110 && fit.over <= 1, tab + ': bar docked at the bottom ' + JSON.stringify(fit));
    await ta.evaluate(el => el.blur()); await p.waitForTimeout(250);
    must(await p.locator('.codekeys').count() === 0, tab + ': bar leaves with the editor');
  }
  await p.evaluate(() => App.setTab('plc')); await p.locator('[data-pl-code]').tap();
  for (const k of ['=', '&', '|', '!']) must(await p.locator('[data-ck="' + k + '"]').count() === 1, 'PLC rung key ' + k);
  must(await p.locator('[data-ck-word="SET"]').count() === 1, 'PLC words');
  await p.evaluate(() => App.setTab('bughunt')); await p.locator('[data-bg-code]').tap(); must(await p.locator('[data-ck="&"]').count() === 1, 'bar in Find the fault');
  for (const [tab, sel, want, never] of [['chip8', '[data-c8-code]', 'DRW', 'LOAD'], ['cluster', '[data-cl-src]', 'jez', 'LOAD'], ['console', '[data-cn-interp]', 'LDI', 'LOAD'], ['gfx', '[data-gf-code]', 'LDI', 'LOAD'], ['arcade', '[data-ar-code]', 'LDI', 'ldi'], ['contest', '[data-ct-code]', 'LDI', 'LOAD']]) {
    await p.evaluate(t => App.setTab(t), tab); await p.waitForTimeout(150); await p.locator(sel).first().tap(); await p.waitForTimeout(100);
    const words = await p.$$eval('[data-ck-word]', els => els.map(e => e.textContent));
    must(words.includes(want) && !words.includes(never), tab + ' words: ' + words.join(' '));
    await p.locator(sel).first().evaluate(el => el.blur()); await p.waitForTimeout(220);
  }
  await p.evaluate(() => App.setTab('contest')); await p.selectOption('[data-ct-lang]', 'mini'); await p.locator('[data-ct-code]').tap();
  must(await p.locator('[data-ck-word="while"]').count() === 1, 'contest in Mini offers Mini words');
  await p.evaluate(() => App.setTab('mach')); const ta = p.locator('[data-mc-code]'); await ta.tap();
  await ta.fill(''); await ta.pressSequentially('loop:\nrj');
  await p.tap('[data-ck-word="rjmp"]'); await ta.pressSequentially('loop');
  must(await ta.inputValue() === 'loop:\nrjmp loop', 'completion: ' + JSON.stringify(await ta.inputValue()));
  await p.tap('[data-ck=","]'); await p.tap('[data-ck="◀"]'); await p.tap('[data-ck=";"]');
  must(await ta.inputValue() === 'loop:\nrjmp loop;,', 'symbol keys and cursor: ' + JSON.stringify(await ta.inputValue()));
  await p.tap('[data-ck="↶"]'); must(!(await ta.inputValue()).includes(';'), 'undo');
  must(await p.evaluate(() => document.activeElement.hasAttribute('data-mc-code')), 'the editor keeps focus while keys are tapped');
  must(await ta.getAttribute('autocapitalize') === 'off' && await ta.getAttribute('autocorrect') === 'off', 'no phone autocorrect in code');
  must(await p.evaluate(() => Object.values(App.save.mach ? App.save.mach.src : {}).some(s => s.includes('rjmp loop'))), 'typed code is saved');
  await ta.fill('  nop'); await ta.press('End'); await ta.press('Enter'); await ta.pressSequentially('x');
  must(await ta.inputValue() === '  nop\n  x', 'Enter keeps the indent: ' + JSON.stringify(await ta.inputValue()));
  await p.tap('[data-ck="✕"]'); must(await p.locator('.codekeys').count() === 0, '✕ closes the bar');
  const d = await open(false); await d.evaluate(() => App.setTab('mach')); await d.click('[data-mc-code]'); await d.waitForTimeout(200);
  must(await d.locator('.codekeys').count() === 0, 'no bar with a mouse');
  console.log(errs.length ? errs.join('\n') : 'codekeys ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
