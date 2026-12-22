'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright'); const errs = [];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
  p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(400);
  async function state() { await p.evaluate(() => window.App.setTab('logic')); await p.waitForTimeout(250); return p.$$eval('.mitem', els => els.map(e => [e.querySelector('span').textContent.split(' ')[0], e.classList.contains('lock')])); }
  // fresh player: only the first missions are open
  let s = Object.fromEntries(await state()); if (s.L4 !== true) errs.push('L4 must be locked for a fresh player: ' + JSON.stringify(s));
  // solved up to the half adder: L4..L9 are ALL open, S1 is not (it still needs L9)
  await p.evaluate(() => { const L = window.App.save.logic; ['T0', 'L1', 'L1b', 'L2', 'L3'].forEach(id => { L[id] = { stars: 1, best: 99 }; }); window.App.persist(); }); await p.waitForTimeout(600); await p.reload(); await p.waitForTimeout(400);
  s = Object.fromEntries(await state());
  for (const id of ['L4', 'L5', 'L6', 'L7', 'L8', 'L9']) if (s[id] !== false) errs.push(id + ' should be open after L3');
  if (s.S1 !== true) errs.push('S1 should still be locked until L9');
  // the old rule still works: solving L9 opens S1
  await p.evaluate(() => { window.App.save.logic.L9 = { stars: 1, best: 99 }; window.App.persist(); }); await p.waitForTimeout(600); await p.reload(); await p.waitForTimeout(400);
  s = Object.fromEntries(await state()); if (s.S1 !== false) errs.push('S1 should open after L9');
  console.log(errs.length ? errs.join('\n') : 'unlock ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
