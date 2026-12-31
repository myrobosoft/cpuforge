'use strict';
// On a phone the help topics are one scrolling row, so the text gets most of the window; numbers on the home screen are Persian in Persian.
const ROOT = require('path').resolve(__dirname, '..', '..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [];
  const must = (c, m) => { if (!c) errs.push(m); };
  for (const lang of ['fa', 'en']) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
    p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + ROOT + '/dist/index.html?lang=' + lang);
    await p.waitForTimeout(500);
    if (lang === 'fa') must(!/[0-9]/.test(await p.locator('[data-dl-streak]').innerText()), 'the streak uses Persian digits');
    await p.locator('button:has-text("❓")').first().click();
    const size = () => p.evaluate(() => {
      const n = document.querySelector('.mnav'), body = document.querySelector('.modal .mbody'), on = n.querySelector('button.on');
      const a = n.getBoundingClientRect(), c = on.getBoundingClientRect();
      return { nav: n.offsetHeight, body: body.clientHeight, seen: c.left >= a.left - 1 && c.right <= a.right + 1, over: document.documentElement.scrollWidth - innerWidth, modalBottom: document.querySelector('.modal').getBoundingClientRect().bottom };
    });
    const ids = await p.$$eval('.mnav button', bs => bs.map(x => x.getAttribute('data-id')));
    for (const id of ids) {
      await p.locator('.mnav button[data-id="' + id + '"]').click();
      const s = await size();
      must(s.nav < 80 && s.body > 500 && s.seen && s.over <= 0 && s.modalBottom <= 844, lang + ' ' + id + ' ' + JSON.stringify(s));
    }
    await p.close();
  }
  console.log(errs.length ? errs.join('\n') : 'help phone ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
