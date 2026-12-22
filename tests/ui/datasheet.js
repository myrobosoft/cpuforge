'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1300, height: 1000 } }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=cpu'); await p.waitForSelector('[data-ds]');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-ds]')]);
  must(/datasheet\.html$/.test(dl.suggestedFilename()), 'file name ' + dl.suggestedFilename());
  const txt = require('fs').readFileSync(await dl.path(), 'utf8'); must(txt.includes('<b>ADD</b>') && txt.includes('MHz'), 'datasheet content');
  console.log(errs.length ? errs.join('\n') : 'datasheet ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
