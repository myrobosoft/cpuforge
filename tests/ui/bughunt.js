'use strict';
// "Find the fault": the broken program fails, the one-line fix earns three stars, syntax errors and hints show.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const B = require(ROOT + '/src/bughunt.js');
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  for (const [lang, w] of [['en', 360], ['fa', 390]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 800 }, isMobile: true, hasTouch: true }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(String(e)));
    await p.goto('file://' + ROOT + '/dist/index.html?lang=' + lang); await p.waitForSelector('[data-menu-grid]');
    await p.evaluate(() => { App.save.seen = true; App.save.tourSeen = new Proxy({}, { get: () => true }); App.persist(); App.setTab('roadmap'); });
    await p.tap('[data-menu=bughunt]');
    must(await p.locator('[data-bg]').count() === B.BUGS.length, lang + ': all puzzles listed');
    for (const bug of B.BUGS) {
      await p.click('[data-bg="' + bug.id + '"]'); await p.click('[data-bg-check]');
      must(await p.locator('[data-bg-res=no]').count() === 1, lang + ' ' + bug.id + ': the broken program fails');
      await p.fill('[data-bg-code]', B.clean(bug)); await p.click('[data-bg-check]');
      must(await p.locator('[data-bg-res=ok]').innerText().then(x => x.startsWith('★★★')).catch(() => false), lang + ' ' + bug.id + ': the fix earns three stars');
    }
    await p.fill('[data-bg-code]', 'zzz !!'); await p.click('[data-bg-check]'); must(await p.locator('[data-bg-res=syntax]').count() === 1, lang + ': a syntax error is reported');
    await p.click('[data-bg-reset]'); await p.click('[data-bg-hint]');
    must(await p.locator('[data-bg-code]').inputValue() === B.broken(B.BUGS[B.BUGS.length - 1]), lang + ': reset brings the broken version back');
    must(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1 && !/\{\d/.test(await p.locator('main').innerText()), lang + ': fits, no placeholders');
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(900); await p.screenshot({ path: require('os').tmpdir() + '/bg_' + lang + '.png', fullPage: false });
    await p.locator('.bg-work').scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await p.screenshot({ path: require('os').tmpdir() + '/bg2_' + lang + '.png' });
    await ctx.close();
  }
  console.log(errs.length ? errs.join('\n') : 'bughunt ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
