'use strict';
// Python and C school: the example steps line by line with its variables, every exercise can be solved in both languages.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const S = require(ROOT + '/src/codeschool.js');
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  for (const [lang, w] of [['en', 360], ['fa', 390]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 800 }, isMobile: true, hasTouch: true }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(String(e)));
    await p.goto('file://' + ROOT + '/dist/index.html?lang=' + lang); await p.waitForSelector('[data-menu-grid]');
    await p.evaluate(() => { App.save.seen = true; App.save.tourSeen = new Proxy({}, { get: () => true }); App.persist(); App.setTab('roadmap'); });
    await p.tap('[data-menu=codeschool]');
    for (const code of S.LANGS) {
      await p.click('[data-cs-lang=' + code + ']');
      const all = S.lessons(code), t = lang + ' ' + code;
      must(await p.locator('[data-as]').count() === all.length, t + ': all lessons listed');
      await p.click('[data-as="' + all[1].id + '"]');
      await p.click('[data-as-step=demo]'); must(await p.locator('[data-as-line]').count() === 1, t + ': first line marked');
      await p.click('[data-as-step=demo]'); must(await p.locator('[data-as-var=a] b').innerText() === '7', t + ': one step stores 7 in a');
      await p.waitForTimeout(500); await p.locator('[data-as-runner=demo]').scrollIntoViewIfNeeded(); await p.screenshot({ path: require('os').tmpdir() + '/cs1_' + lang + code + '.png' });
      await p.click('[data-as-go=demo]'); must(await p.locator('[data-as-halted=demo]').count() === 1, t + ': runs to the end');
      for (const l of all) {
        await p.click('[data-as="' + l.id + '"]'); await p.click('[data-as-check]');
        must(await p.locator('[data-as-res=no]').count() === 1, t + ' ' + l.id + ': the starter is not a solution');
        await p.fill('[data-as-code]', l.solution); await p.click('[data-as-check]');
        must(await p.locator('[data-as-res=ok]').innerText().then(x => x.startsWith('★★★')).catch(() => false), t + ' ' + l.id + ': solution passes');
      }
      await p.click('[data-as="' + all[2].id + '"]'); await p.click('[data-as-watch]'); await p.click('[data-as-go=mine]');
      must(await p.locator('[data-as-out=mine]').innerText().then(x => /7\s+14\s*$/.test(x)), t + ': own program can be watched');
      await p.fill('[data-as-code]', code === 'py' ? 'a = = 1' : 'void main() { a = ; }'); await p.click('[data-as-check]'); must(await p.locator('[data-as-res=syntax] [data-err-line="1"]').count() === 1, t + ': mistake shown with its line');
      await p.fill('[data-as-code]', ''); await p.locator('[data-as-code]').tap(); must(await p.locator('[data-ck-word="' + (code === 'py' ? 'print' : 'PORTB') + '"]').count() === 1, t + ': code keys offer the words');
      await p.locator('[data-as-code]').evaluate(el => el.blur()); await p.waitForTimeout(250);
      must(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1 && !/\{\d|\b(cds|as)_/.test(await p.locator('main').innerText()), t + ': fits, no placeholders');
      await p.locator('[data-as-task]').scrollIntoViewIfNeeded(); await p.screenshot({ path: require('os').tmpdir() + '/cs2_' + lang + code + '.png' });
    }
    await p.click('[data-cs-lang=py]'); await p.click('[data-as=PY5]'); await p.click('[data-cs-lang=c]');
    must(await p.locator('[data-as=CC5].on').count() === 1, lang + ': changing language keeps the exercise');
    await ctx.close();
  }
  console.log(errs.length ? errs.join('\n') : 'codeschool ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
