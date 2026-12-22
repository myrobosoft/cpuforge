'use strict';
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = []; const must = (c, m) => { if (!c) errs.push(m); };
  const pkg = require('../../package.json');
  for (const [name, ctxOpt] of [['desktop', { viewport: { width: 1200, height: 800 } }], ['phone', { ...devices['iPhone 13'] }]]) {
    const ctx = await b.newContext(ctxOpt), p = await ctx.newPage();
    p.on('pageerror', e => errs.push('pageerror ' + String(e).slice(0, 120)));
    await p.goto('file://' + require('path').resolve(__dirname, '../../dist/index.html?lang=fa')); await p.waitForTimeout(300);
    await p.click('[data-cfg] summary'); await p.waitForSelector('[data-about]');
    must((await p.textContent('[data-about-by]')).includes(pkg.author), name + ': creator name shown');
    must((await p.textContent('[data-about-ver]')).includes(pkg.version), name + ': version shown');
    must((await p.getAttribute('[data-about-src]', 'href')) === pkg.homepage, name + ': source link');
    must((await p.getAttribute('[data-about-src]', 'rel')).includes('noopener'), name + ': link has noopener');
    must(await p.getAttribute('meta[name=author]', 'content') === pkg.author, name + ': meta author');
    must(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), name + ': no horizontal scroll');
    // English too
    await p.evaluate(() => { App.lang = 'en'; App.save.lang = 'en'; }); await p.click('[data-lang]'); await p.click('[data-lang]'); await p.waitForTimeout(150);
    await ctx.close();
  }
  console.log(errs.length ? errs.join('\n') : 'about ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
