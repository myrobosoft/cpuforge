'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright'); const K = require('../../src/contest.js');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } }), errs = [];
  p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('dialog', d => d.accept());
  const clock = (d) => p.addInitScript((day) => { const R = Date; window.Date = class extends R { constructor(...a) { if (a.length === 0) { const [y, m, dd] = day.split('-').map(Number); super(y, m - 1, dd, 12, 0, 0); } else super(...a); } static now() { const [y, m, dd] = day.split('-').map(Number); return new R(y, m - 1, dd, 12).getTime(); } }; }, d);
  await clock('2026-06-01'); // P1 is the problem of the day
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(500);
  await p.evaluate(() => { App.resetSave(); }); await p.waitForTimeout(500); await p.reload(); await p.waitForTimeout(600);
  const card = async () => p.$eval('[data-daily]', e => e.getAttribute('data-daily'));
  if ((await card()) !== 'P1:0') errs.push('card before: ' + (await card()));
  await p.click('[data-dl-go]'); await p.waitForTimeout(500);
  if (!(await p.$('.mitem[data-ct="P1"].on'))) errs.push('daily button did not open P1');
  await p.fill('[data-ct-code]', K.REF.P1); await p.click('[data-ct-submit]'); await p.waitForTimeout(1500);
  const sv = await p.evaluate(() => App.save.daily);
  if (!sv || sv.streak !== 1 || sv.done['2026-06-01'] !== 'P1') errs.push('daily state ' + JSON.stringify(sv));
  await p.evaluate(() => App.setTab('roadmap')); await p.waitForTimeout(400);
  if ((await card()) !== 'P1:1') errs.push('card after: ' + (await card()));
  if ((await p.$eval('[data-dl-streak]', e => +e.getAttribute('data-dl-streak'))) !== 1) errs.push('streak shown');
  // a full-score solve of a problem that is NOT today's does not count
  await p.evaluate(() => { App.dailyDone('P5'); }); if ((await p.evaluate(() => App.save.daily.streak)) !== 1) errs.push('wrong problem counted');
  // next day, same save: streak stays alive until midnight after; solving the new daily makes it 2
  await p.evaluate(() => App.persist()); await p.waitForTimeout(500);
  const save = await p.evaluate(() => JSON.stringify(App.save));
  const p2 = await b.newPage({ viewport: { width: 1100, height: 900 } }); p2.on('pageerror', e => errs.push('p2 ' + e.message));
  await p2.addInitScript((o) => { const R = Date, [y, m, dd] = o.day.split('-').map(Number); window.Date = class extends R { constructor(...a) { if (a.length === 0) super(y, m - 1, dd, 12); else super(...a); } static now() { return new R(y, m - 1, dd, 12).getTime(); } }; try { localStorage.setItem('__seed', o.sv); } catch (e) { /* ignore */ } }, { day: '2026-06-02', sv: save });
  await p2.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p2.waitForTimeout(400);
  const alive = await p2.evaluate(() => window.Daily.alive(JSON.parse(localStorage.getItem('__seed')).daily, App.today()));
  if (alive !== 1) errs.push('streak should be alive the next day: ' + alive);
  const nextProblem = await p2.evaluate(() => App.dailyProblem().id); if (nextProblem !== 'P6') errs.push('day 2 problem ' + nextProblem);
  console.log(errs.length ? errs.join('\n') : 'daily ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
