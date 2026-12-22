'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 }, acceptDownloads: true }); const errs = []; const must = (c, m) => { if (!c) errs.push(m); };
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(300);
  const mk = (id, evs) => ({ format: 'cpu-forge-research', version: 1, id, start: '2026-12-01', events: evs });
  const j = (t, m, s) => ({ t, k: 'judge', tab: 'logic', m, s, p: 0 });
  const files = [
    { name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(mk('aaaa1111', [j(10, 'L1', 2), j(40, 'L2', 0)]))) },
    { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(mk('bbbb2222', [j(5, 'L1', 1), j(30, 'L2', 0)]))) },
    { name: 'junk.json', mimeType: 'application/json', buffer: Buffer.from('{not json') }
  ];
  await p.click('[data-profile] summary >> nth=0').catch(() => {}); // pf details is not the research one; open research below
  await p.evaluate(() => { document.querySelector('[data-pf-details]').open = true; document.querySelector('[data-research]').open = true; document.querySelector('[data-class]').open = true; });
  await p.setInputFiles('[data-class-file]', files); await p.waitForSelector('[data-class-n]'); 
  must(await p.getAttribute('[data-class-n]', 'data-class-n') === '2', 'two students loaded, junk skipped');
  must(await p.locator('[data-class-out] th').count() === 12, 'both tables have header cells: ' + await p.locator('[data-class-out] th').count());
  must(await p.locator('[data-class-m="logic:L2"]').count() === 1, 'L2 row exists');
  must((await p.locator('[data-class-m="logic:L2"]').getAttribute('class')) === 'fail', 'L2 flagged as stuck');
  must((await p.locator('[data-class-m="logic:L1"]').getAttribute('class')) === '', 'L1 not flagged');
  const dl = p.waitForEvent('download'); await p.click('[data-class-csv]'); const d = await dl; must(/class\.csv$/.test(d.suggestedFilename()), 'csv download name');
  const txt = require('fs').readFileSync(await d.path(), 'utf8'); must(txt.split('\n').filter(Boolean).length === 5, 'csv has header + 4 rows: ' + txt.split('\n').length);
  console.log(errs.length ? errs.join('\n') : 'classreport ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
