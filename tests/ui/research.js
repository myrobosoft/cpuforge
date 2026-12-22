'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright'); const errs = [];
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1200, height: 900 } }); const p = await ctx.newPage();
  p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(400);
  // off by default: playing records nothing
  await p.evaluate(() => { window.App.save.unlockAll = true; window.App.setTab('logic'); window.App.setTab('roadmap'); }); await p.waitForTimeout(300);
  if (await p.evaluate(() => !!window.App.save.research)) errs.push('research must be off by default');
  await p.click('[data-research] summary'); await p.waitForTimeout(100);
  if ((await p.$eval('[data-research]', e => e.getAttribute('data-research'))) !== 'off') errs.push('panel should say off');
  if (await p.$('[data-rs-export]')) errs.push('no export button before anything was recorded');
  // switch on, then play
  await p.click('[data-rs-on]'); await p.waitForTimeout(150);
  if ((await p.$eval('[data-research]', e => e.getAttribute('data-research'))) !== 'on') errs.push('panel should say on');
  await p.evaluate(() => { window.App.setTab('logic'); }); await p.waitForTimeout(300);
  const mid = await p.evaluate(() => window.App.curMission('logic')); if (!mid) errs.push('no current logic mission');
  await p.click('.hints button.ghost'); await p.waitForTimeout(100);               // first hint
  await p.evaluate(() => { window.App.won(0, 0); window.App.won(2, 0); }); await p.waitForTimeout(100);
  await p.evaluate(() => window.App.setTab('roadmap')); await p.waitForTimeout(300);
  const ev = await p.evaluate(() => window.App.save.research.events.map(e => e.k + ':' + e.tab + ':' + (e.m || '') + ':' + (e.s === undefined ? '' : e.s) + ':' + (e.l === undefined ? '' : e.l)));
  const want = ['tab:logic', 'hint:logic:' + mid, 'judge:logic:' + mid + ':0', 'judge:logic:' + mid + ':2', 'tab:roadmap'];
  want.forEach(w => { if (!ev.some(x => x.startsWith(w))) errs.push('missing event ' + w + ' in ' + JSON.stringify(ev)); });
  // stop: nothing more is recorded, the data stays
  await p.click('[data-research] summary').catch(() => {}); 
  if (!(await p.$eval('[data-research]', e => e.open))) await p.click('[data-research] summary');
  await p.click('[data-rs-off]'); await p.waitForTimeout(150);
  const before = await p.evaluate(() => window.App.save.research.events.length);
  await p.evaluate(() => { window.App.setTab('cpu'); window.App.setTab('roadmap'); }); await p.waitForTimeout(200);
  const after = await p.evaluate(() => window.App.save.research.events.length); if (after !== before) errs.push('recording continued after stop: ' + before + ' -> ' + after);
  // survive a reload
  await p.waitForTimeout(600); await p.reload(); await p.waitForTimeout(400);
  if ((await p.evaluate(() => window.App.save.research && window.App.save.research.events.length)) !== before) errs.push('timeline lost after reload');
  // export a valid anonymous file
  if (!(await p.$eval('[data-research]', e => e.open))) await p.click('[data-research] summary');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-rs-export]')]);
  const txt = require('fs').readFileSync(await dl.path(), 'utf8'), doc = JSON.parse(txt);
  if (doc.format !== 'cpu-forge-research' || !doc.summary.missions['logic:' + mid]) errs.push('bad export: ' + txt.slice(0, 200));
  else { const s = doc.summary.missions['logic:' + mid]; if (s.hint1 !== 1 || s.wins !== 1 || s.bestStars !== 2 || s.judges !== 2) errs.push('summary wrong ' + JSON.stringify(s)); }
  if (/"src"|"code"|"name"|circuit/.test(txt)) errs.push('export must not contain code or names');
  if (!/^cpu-forge-research-[0-9a-f]{8}\.json$/.test(dl.suggestedFilename())) errs.push('file name ' + dl.suggestedFilename());
  // delete
  p.once('dialog', d => d.accept()); await p.click('[data-rs-clear]'); await p.waitForTimeout(200);
  if (await p.evaluate(() => !!window.App.save.research)) errs.push('timeline not deleted');
  // phone: no horizontal scroll with the panel open
  await p.setViewportSize({ width: 390, height: 800 }); await p.waitForTimeout(200);
  if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) errs.push('hscroll on phone');
  console.log(errs.length ? errs.join('\n') : 'research ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
