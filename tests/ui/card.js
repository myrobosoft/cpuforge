'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 }, acceptDownloads: true }); const errs = []; const must = (c, m) => { if (!c) errs.push(m); };
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(300);
  await p.evaluate(() => { App.save.logic = { L1: { stars: 2 }, L2: { stars: 1 } }; App.persist(); });
  await p.waitForTimeout(700); await p.reload(); await p.waitForTimeout(400);
  must(await p.locator('[data-card]').count() === 0, 'no card until asked');
  must(await p.getAttribute('[data-pf-total]', 'data-pf-total') === '3', 'profile counts the seeded stars');
  await p.click('[data-card-make]'); await p.waitForSelector('canvas[data-card]');
  const info = await p.evaluate(() => { const c = document.querySelector('canvas[data-card]'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let lit = 0; for (let i = 0; i < d.length; i += 4 * 97) if (d[i] > 120 || d[i + 1] > 120 || d[i + 2] > 120) lit++; return { w: c.width, h: c.height, lit }; });
  must(info.w === 1080 && info.h === 1350, 'card size ' + info.w + 'x' + info.h); must(info.lit > 200, 'card has content (' + info.lit + ')');
  const dl = p.waitForEvent('download'); await p.click('[data-card-save]'); const d = await dl;
  must(d.suggestedFilename() === 'cpu-forge-card.png', 'png name'); const buf = fs.readFileSync(await d.path());
  must(buf.slice(0, 8).toString('hex') === '89504e470d0a1a0a', 'valid PNG signature'); must(buf.length > 5000, 'png not empty (' + buf.length + ')');
  if (process.env.SHOT) fs.writeFileSync(process.env.SHOT + '/card.png', buf);
  console.log(errs.length ? errs.join('\n') : 'card ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
