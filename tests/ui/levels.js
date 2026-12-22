'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright'); const errs = [];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
  p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(400);
  await p.evaluate(() => window.App.setTab('contest')); await p.waitForTimeout(300);
  const lv = await p.$$eval('[data-lv]', els => els.map(e => e.closest('[data-ct]').getAttribute('data-ct') + '=' + e.textContent));
  const want = { P2: '●○○', P3: '●○○', P5: '●○○', P4: '●●○', P1: '●●○', P6: '●●●', A1: '●○○', A2: '●●○', A3: '●●○', A4: '●●●', A5: '●●●' };
  Object.keys(want).forEach(k => { if (!lv.includes(k + '=' + want[k])) errs.push('contest ' + k + ' should show ' + want[k] + ', list: ' + lv.join(' ')); });
  await p.evaluate(() => window.App.setTab('plc')); await p.waitForTimeout(300);
  const opts = await p.$$eval('[data-pl-task] option', els => els.map(e => e.textContent));
  const nTasks = await p.evaluate(() => window.Plc.TASKS.length); if (opts.length !== nTasks || nTasks < 12 || !opts.every(o => /[●○]{3}/.test(o))) errs.push('plc options lack dots: ' + opts.join(' | '));
  if (!/P8.*●●●/.test(opts.join('\n'))) errs.push('P8 should be hard');
  console.log(errs.length ? errs.join('\n') : 'levels ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
