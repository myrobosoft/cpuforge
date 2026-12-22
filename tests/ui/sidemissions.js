'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 900 } }), errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=logic'); await p.waitForSelector('.mlist');
  const state = () => p.evaluate(() => { const o = {}; document.querySelectorAll('.mlist .mitem').forEach((e) => { const t = e.textContent; const m = /(?:✦ )?([A-Z][0-9]+[a-z]?) ·/.exec(t); if (m) o[m[1]] = { lock: e.classList.contains('lock'), side: t.indexOf('✦') === 0 }; }); return o; });
  let s = await state();
  const must = (c, m) => { if (!c) errs.push(m); };
  must(s.L2b && s.L2b.side, 'L2b shows the side marker'); must(s.L2b.lock, 'L2b locked at start'); must(s.L2 && !s.L2.side, 'L2 has no marker');
  // solve L2 and L3 in the save only
  await p.evaluate(() => { App.save.logic = { T0: { stars: 1 }, L1: { stars: 1 }, L1b: { stars: 1 }, L2: { stars: 1 }, L3: { stars: 1 } }; App.persist(); });
  await p.waitForTimeout(600); await p.reload(); await p.waitForSelector('.mlist'); s = await state();
  must(s.L2b && !s.L2b.lock, 'L2b opens once L2 is solved'); must(s.L3b && !s.L3b.lock, 'L3b opens once L3 is solved');
  must(s.L4 && !s.L4.lock, 'L4 opens without solving the side mission L3b'); must(s.L5b && s.L5b.lock, 'L5b still locked (L5 unsolved)');
  must(s.B1a && s.B1a.lock && s.B1 && s.B1.lock, 'later missions stay locked');
  // fresh-save style: a save that only solved the main path keeps working (no side mission blocks anything)
  await p.evaluate(() => { const o = { T0: { stars: 1 } }; ['L1', 'L1b', 'L1c', 'L1d', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L7d', 'L8', 'L9', 'S1', 'S2', 'S3', 'S4', 'S5'].forEach((k) => { o[k] = { stars: 1 }; }); App.save.logic = o; App.persist(); });
  await p.waitForTimeout(600); await p.reload(); await p.waitForSelector('.mlist'); s = await state();
  must(!s.B1.lock, 'B1 opens after S5 although the side missions B1a/S1b were skipped'); must(!s.S2.lock, 'S2 opens after S1 without S1b');
  // ---- the "next step" suggestion must follow the main path past side missions (CPU and logic)
  await p.evaluate(() => { App.save.logic = { T0: { stars: 1 }, L1: { stars: 1 }, L1b: { stars: 1 }, L1c: { stars: 1 }, L1d: { stars: 1 }, L2: { stars: 1 } }; App.save.cpu = {}; App.persist(); });
  const nx = await p.evaluate(() => App.nextStep());
  must(nx.tab === 'logic' && nx.id === 'L3', 'next step after L2 is L3, not a side mission (got ' + JSON.stringify(nx) + ')');
  await p.evaluate(() => { const o = { T0: { stars: 1 } }; ['L1', 'L1b', 'L1c', 'L1d', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L7d', 'L8', 'L9', 'S1', 'S2', 'S3', 'S4', 'S5', 'B1', 'B2', 'B2b', 'B3', 'B4', 'B5', 'B6'].forEach((k) => { o[k] = { stars: 1 }; }); App.save.logic = o; App.save.cpu = { C1: { stars: 3 }, C2: { stars: 3 } }; });
  const nx2 = await p.evaluate(() => App.nextStep());
  must(nx2.tab === 'cpu' && nx2.id === 'C3', 'next CPU step after C2 is C3 (got ' + JSON.stringify(nx2) + ')');
  // ---- CPU list: side missions marked, locked until their parent is solved, main path not blocked by them
  await p.evaluate(() => { App.save.cpu = { C1: { stars: 3 }, C2: { stars: 3 } }; App.save.cpuSub = 'program'; App.persist(); });
  await p.waitForTimeout(600); await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=cpu'); await p.waitForSelector('.mlist');
  const cs = await p.evaluate(() => { const o = {}; document.querySelectorAll('.mlist .mitem').forEach((e) => { const m = /(?:✦ )?(C[0-9]+[a-z]?) ·/.exec(e.textContent); if (m) o[m[1]] = { lock: e.classList.contains('lock'), side: e.textContent.indexOf('✦') === 0 }; }); return o; });
  must(cs.C2b && cs.C2b.side && !cs.C2b.lock, 'C2b is a marked side mission and open after C2'); must(cs.C2c && !cs.C2c.lock, 'C2c open after C2');
  must(cs.C3 && !cs.C3.lock, 'C3 opens without the side missions'); must(cs.C4b && cs.C4b.lock && cs.C7b && cs.C7b.lock, 'later side missions stay locked');
  console.log(errs.length ? errs.join('\n') : 'sidemissions ui OK (' + Object.keys(s).length + ' missions listed)'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
