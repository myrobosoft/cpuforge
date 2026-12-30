'use strict';
// Code that is only shown (examples in the schools, the help, listings) has line numbers, without changing its text.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForSelector('[data-menu-grid]');
  await p.evaluate(() => { App.save.seen = true; App.save.unlockAll = true; App.save.tourSeen = new Proxy({}, { get: () => true }); App.persist(); });
  // every visible <pre> outside the CPU editor: each of its lines carries a number
  const bare = () => p.evaluate(() => [...document.querySelectorAll('pre')].filter(e => e.checkVisibility() && !e.matches('.edcol pre, [data-pz-brief]') && e.textContent.trim().includes('\n'))
    .filter(e => !e.classList.contains('ln') || e.children.length !== e.textContent.replace(/\n$/, '').split('\n').length || getComputedStyle(e.children[0], '::before').content === 'none').map(e => e.className + ': ' + e.textContent.slice(0, 40)));
  for (const tab of ['codeschool', 'asmschool']) {
    await p.evaluate(t => App.setTab(t), tab); await p.waitForTimeout(150);
    must(await p.locator('pre.as-src.ln').count() === 1, tab + ': the example is numbered before it runs');
    let x = await bare(); must(!x.length, tab + ' example ' + x);
    await p.click('[data-as-step=demo]'); await p.waitForTimeout(100);
    must(await p.locator('[data-as-runner=demo] pre.ln > .cl.on').count() === 1, tab + ': numbered while stepping');
    must(await p.evaluate(() => { const t = [...document.querySelectorAll('[data-as-runner=demo] > pre.ln > .cl')].map(e => e.getBoundingClientRect().top); return t.every((y, i) => !i || y - t[i - 1] > 8 && y - t[i - 1] < 40); }), tab + ': one row per line, no gaps');
    x = await bare(); must(!x.length, tab + ' stepping ' + x);
    await p.screenshot({ path: require('os').tmpdir() + '/ln_' + tab + '.png' });
  }
  await p.evaluate(() => App.setTab('mach')); await p.waitForTimeout(200); await p.click('[data-help]'); await p.waitForTimeout(300);
  let seen = 0;
  const tabs = await p.evaluate(() => [...document.querySelectorAll('[role=dialog] [role=tab], [role=dialog] [data-htab], [role=dialog] summary')].length);
  for (let i = 0; i < tabs; i++) {
    await p.evaluate(n => [...document.querySelectorAll('[role=dialog] [role=tab], [role=dialog] [data-htab], [role=dialog] summary')][n]?.click(), i); await p.waitForTimeout(80);
    const x = await bare(); must(!x.length, 'help ' + x); seen += await p.locator('pre.hcode.ln').count();
  }
  seen += await p.locator('pre.hcode.ln').count();
  must(seen > 0, 'the help has numbered examples (' + tabs + ' sections)');
  await p.screenshot({ path: require('os').tmpdir() + '/ln_help.png' });
  console.log(errs.length ? errs.join('\n') : 'codenumbers ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
