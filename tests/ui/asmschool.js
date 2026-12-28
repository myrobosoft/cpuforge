'use strict';
// Assembly school: the example steps line by line, every exercise can be solved, mistakes are explained.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const S = require(ROOT + '/src/asmschool.js');
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  for (const [lang, w] of [['en', 360], ['fa', 390]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 800 }, isMobile: true, hasTouch: true }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(String(e)));
    await p.goto('file://' + ROOT + '/dist/index.html?lang=' + lang); await p.waitForSelector('[data-menu-grid]');
    await p.evaluate(() => { App.save.seen = true; App.save.tourSeen = new Proxy({}, { get: () => true }); App.persist(); App.setTab('roadmap'); });
    await p.evaluate(() => App.setTab('contest')); await p.tap('[data-asm-first]');
    must(await p.evaluate(() => App.tab === 'asmschool'), lang + ': the newcomer link opens the school');
    await p.evaluate(() => App.setTab('plc')); must(await p.locator('[data-asm-first]').count() === 0, lang + ': not shown where assembly is not needed');
    await p.evaluate(() => { App.save.asmschool.stars = { W1: 3, W2: 3, W3: 3 }; App.setTab('cpu'); }); must(await p.locator('[data-asm-first]').count() === 0, lang + ': gone after three lessons');
    await p.evaluate(() => { App.save.asmschool.stars = {}; App.setTab('roadmap'); });
    await p.tap('[data-menu=asmschool]');
    must(await p.locator('[data-as]').count() === S.LESSONS.length, lang + ': all lessons listed');
    await p.click('[data-as-step=demo]'); must(await p.locator('[data-as-line="1"]').count() === 1, lang + ': first line marked');
    await p.click('[data-as-step=demo]'); must(await p.locator('[data-as-runner=demo] [data-as-reg=R0] b').innerText() === '5' && await p.locator('[data-as-line="2"]').count() === 1, lang + ': one step loads R0');
    await p.waitForTimeout(700); await p.locator('[data-as-runner=demo]').scrollIntoViewIfNeeded(); await p.screenshot({ path: require('os').tmpdir() + '/as1_' + lang + '.png' });
    await p.click('[data-as-go=demo]'); must(await p.locator('[data-as-halted=demo]').count() === 1, lang + ': runs to the end');
    for (const l of S.LESSONS) {
      await p.click('[data-as="' + l.id + '"]'); await p.click('[data-as-check]');
      must(await p.locator('[data-as-res=no]').count() === 1, lang + ' ' + l.id + ': the starter is not a solution');
      await p.fill('[data-as-code]', l.solution); await p.click('[data-as-check]');
      must(await p.locator('[data-as-res=ok]').innerText().then(x => x.startsWith('★★★')).catch(() => false), lang + ' ' + l.id + ': solution passes');
    }
    await p.click('[data-as=W7]'); await p.click('[data-as-watch]'); await p.click('[data-as-go=mine]');
    must(await p.locator('[data-as-out=mine]').innerText().then(x => /1\s*$/.test(x)), lang + ': own program can be watched');
    await p.fill('[data-as-code]', 'FOO'); await p.click('[data-as-check]'); must(await p.locator('[data-as-res=syntax]').count() === 1, lang + ': syntax error shown');
    await p.fill('[data-as-code]', 'x: JMP x'); await p.click('[data-as-check]'); must(await p.locator('[data-as-res=no]').count() === 1, lang + ': endless loop reported');
    await p.fill('[data-as-code]', ''); await p.locator('[data-as-code]').tap(); must(await p.locator('[data-ck-word="LDI"]').count() === 1, lang + ': code keys offer the instructions');
    await p.locator('[data-as-code]').evaluate(el => el.blur()); await p.waitForTimeout(250);
    must(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1 && !/\{\d/.test(await p.locator('main').innerText()), lang + ': fits, no placeholders');
    await p.click('[data-as=W6]'); await p.fill('[data-as-code]', 'IN R0\nOUT R0\nHLT'); await p.click('[data-as-check]'); await p.waitForTimeout(900);
    await p.locator('[data-as-task]').scrollIntoViewIfNeeded(); await p.screenshot({ path: require('os').tmpdir() + '/as2_' + lang + '.png' });
    await ctx.close();
  }
  console.log(errs.length ? errs.join('\n') : 'asmschool ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
