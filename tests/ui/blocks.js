'use strict';
// Real UI: pack a solved full adder (L4) into a block, then in the sandbox wire a 1-bit adder from the block with the mouse
// (checks multi-output wiring) and verify the sandbox truth table.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
const { REF, build } = require('../ref_logic.js');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1400, height: 1000 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept(d.type() === 'prompt' ? 'FA' : undefined));
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const circ = build('L4', REF.L4).c;
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=logic'); await p.waitForSelector('svg.cv');
  await p.evaluate((c) => { App.save.unlockAll = true; App.save.circuits.L4 = c; App.save.lastLogic = 'L4'; App.persist(); }, circ);
  await p.waitForTimeout(400); await p.reload(); await p.waitForSelector('svg.cv');
  await p.locator('[data-pack]').click();
  must(await p.locator('.blkchip').count() === 1, 'block saved');
  await p.locator('.mitem').first().click();                                   // sandbox
  for (const k of [0, 0, 0, 1, 1]) await p.locator('.pal > button.ghost').nth(k).click();
  await p.locator('.blkchip button').first().click();
  await p.locator('svg.cv').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  const ports = () => p.evaluate(() => [...document.querySelectorAll('[data-out],[data-in]')].map(e => { const r = e.getBoundingClientRect(); return { out: e.getAttribute('data-out'), fp: e.getAttribute('data-fp'), inn: e.getAttribute('data-in'), x: r.x + r.width / 2, y: r.y + r.height / 2 }; }));
  const info = await p.evaluate(() => { const c = JSON.parse(JSON.stringify(App.save.circuits.sandbox || {})); return c; });
  const nodes = await p.evaluate(() => [...document.querySelectorAll('[data-node]')].map(e => e.getAttribute('data-node')));
  const P = await ports(); const blk = nodes[nodes.length - 1];
  const drag = async (a, c) => { await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move((a.x + c.x) / 2, (a.y + c.y) / 2, { steps: 4 }); await p.mouse.move(c.x, c.y, { steps: 4 }); await p.mouse.up(); };
  const blkIns = P.filter(q => q.inn && q.inn.startsWith(blk + ':')), blkOuts = P.filter(q => q.out === blk);
  must(blkIns.length === 3 && blkOuts.length === 2, 'block has 3 inputs / 2 outputs, got ' + blkIns.length + '/' + blkOuts.length);
  const swOuts = nodes.slice(0, 3).map(id => P.find(q => q.out === id)), ledIns = nodes.slice(3, 5).map(id => P.find(q => q.inn === id + ':0'));
  for (let i = 0; i < 3; i++) await drag(swOuts[i], blkIns[i]);
  for (let i = 0; i < 2; i++) { const P2 = await ports(); await drag(P2.find(q => q.out === blk && q.fp === String(i)), P2.find(q => q.inn === nodes[3 + i] + ':0')); }
  const wires = await p.evaluate(() => App.save.circuits.sandbox ? 1 : 0); await p.waitForTimeout(300);
  const rows = await p.evaluate(() => [...document.querySelectorAll('.tbl')].filter(t => !t.closest('[data-puzzle]')).flatMap(t => [...t.querySelectorAll('tr')].slice(1)).map(r => [...r.children].map(c => c.textContent.trim())));
  must(rows.length === 8, 'sandbox table has 8 rows, got ' + rows.length + JSON.stringify(rows));
  const ok = rows.every(r => { const v = r.map(Number), a = v[0] + v[1] + v[2]; return v.length === 5 && (v[3] === a % 2 && v[4] === (a > 1 ? 1 : 0)) || (v[3] === (a > 1 ? 1 : 0) && v[4] === a % 2); });
  must(ok, 'rows are a full adder: ' + JSON.stringify(rows));
  await p.waitForTimeout(400); await p.reload(); await p.waitForSelector('svg.cv');                       // persists
  must(await p.locator('.blkchip').count() === 1, 'block persists after reload');
  await p.screenshot({ path: require('os').tmpdir() + '/blocks.png' });
  console.log(errs.join('\n') || 'BLOCKS UI OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
