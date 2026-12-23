'use strict';
// Default language is English; ?lang=fa / ?lang=en choose it for that visit; a saved Persian choice is kept.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const probe = async (url, label, expectLang, expectDir) => {
    const ctx = await b.newContext(), p = await ctx.newPage(); p.on('pageerror', e => errs.push('pageerror ' + e.message));
    await p.goto('file://' + ROOT + '/dist/index.html' + url); await p.waitForTimeout(350);
    const r = await p.evaluate(() => [App.lang, document.documentElement.lang, document.documentElement.dir, document.querySelector('[data-lang]').textContent.trim()]);
    must(r[0] === expectLang && r[1] === expectLang && r[2] === expectDir, label + ': ' + JSON.stringify(r));
    must(String(r[3]).trim().endsWith(expectLang === 'en' ? 'فا' : 'EN'), label + ': the toggle offers the other language');
    await ctx.close();
  };
  await probe('', 'no parameter', 'en', 'ltr');
  await probe('?lang=fa', '?lang=fa', 'fa', 'rtl');
  await probe('?lang=en', '?lang=en', 'en', 'ltr');
  await probe('?lang=xx', 'unknown value falls back to English', 'en', 'ltr');
  // a returning Persian player keeps Persian
  const ctx = await b.newContext(), p = await ctx.newPage(); await p.goto('file://' + ROOT + '/dist/index.html');
  await p.evaluate(() => { App.save.lang = 'fa'; App.persist(); }); await p.waitForTimeout(400); await p.reload(); await p.waitForTimeout(350);
  must(await p.evaluate(() => App.lang) === 'fa', 'a saved Persian choice is kept on the next visit');
  // choosing English with the button is kept too
  await p.click('[data-lang]'); await p.waitForTimeout(350); await p.reload(); await p.waitForTimeout(350);
  must(await p.evaluate(() => App.lang) === 'en', 'switching to English is remembered');
  console.log(errs.length ? errs.join('\n') : 'lang ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
