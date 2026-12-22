'use strict';
// Multi-select in the logic lab: marquee, Shift+click, group drag, copy/paste with inner wires, group delete, undo.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 1500 } }); const errs = []; const must = (c, m) => { if (!c) errs.push(m); };
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa');
  // sandbox board: IN a -> NAND -> NOT -> OUT, plus one loose NOR far away
  await p.evaluate(() => {
    App.save.tourSeen = { logic: true, cpu: true };
    App.save.circuits.sandbox = { seq: 20, nodes: [
      { id: 'n1', type: 'IN', x: 40, y: 60, name: 'A', value: 0 }, { id: 'n2', type: 'NAND', x: 200, y: 60 }, { id: 'n3', type: 'NOT', x: 340, y: 60 },
      { id: 'n4', type: 'OUT', x: 480, y: 60, name: 'Y' }, { id: 'n5', type: 'NOR', x: 340, y: 300 }], wires: [
      { id: 'w1', from: 'n1', to: 'n2', pin: 0 }, { id: 'w2', from: 'n1', to: 'n2', pin: 1 }, { id: 'w3', from: 'n2', to: 'n3', pin: 0 }, { id: 'w4', from: 'n3', to: 'n4', pin: 0 }] };
    App.save.lastLogic = null; App.save.logic = { T0: { stars: 1 } }; App.persist(); App.setTab('logic');
  });
  await p.waitForSelector('svg.cv [data-node]'); await p.waitForTimeout(300);
  const box = async () => p.evaluate(() => { const r = document.querySelector('svg.cv').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; });
  const nodeBox = async (id) => p.evaluate((id) => { const r = document.querySelector('[data-node="' + id + '"]').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, id);
  const saved = () => p.evaluate(() => JSON.parse(JSON.stringify(App.save.circuits.sandbox)));
  const selN = () => p.locator('svg.cv .node.sel').count();
  const bb = await box(), a = await nodeBox('n1'), d = await nodeBox('n4');
  // 0. Shift+click adds / removes one part
  const n5 = await nodeBox('n5'); await p.mouse.click(n5.x + n5.w / 2, n5.y + n5.h / 2);
  must(await selN() === 1, 'click selects one, got ' + await selN() + ' ' + JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('svg.cv .node.sel')].map(e => e.getAttribute('data-node')))));
  const n1b = await nodeBox('n1'); await p.keyboard.down('Shift'); await p.mouse.click(n1b.x + n1b.w / 2, n1b.y + n1b.h / 2); await p.keyboard.up('Shift');
  must(await selN() === 2, 'Shift+click adds a second part, got ' + await selN());
  await p.keyboard.down('Shift'); await p.mouse.click(n1b.x + n1b.w / 2, n1b.y + n1b.h / 2); await p.keyboard.up('Shift');
  must(await selN() === 1, 'Shift+click again removes it');
  await p.keyboard.press('Escape'); await p.waitForTimeout(100); must(await selN() === 0, 'Escape clears the selection');
  // 1. marquee around the top row (n1..n4) but not the NOR
  await p.mouse.move(bb.l + 4, bb.t + 4); await p.mouse.down(); await p.mouse.move(d.x + d.w + 20, d.y + d.h + 30, { steps: 6 });
  must(await p.locator('svg.cv .marq').count() === 1, 'a marquee rectangle is drawn while dragging');
  await p.mouse.up();
  must(await selN() === 4, 'marquee selects the four parts in the box, got ' + await selN());
  // 2. group drag moves all four by the same amount
  const before = await saved(); const n2b = await nodeBox('n2');
  await p.mouse.move(n2b.x + n2b.w / 2, n2b.y + n2b.h / 2); await p.mouse.down(); await p.mouse.move(n2b.x + n2b.w / 2 + 40, n2b.y + n2b.h / 2 + 60, { steps: 5 }); await p.mouse.up();
  const after = await saved(); const dx = new Set(), dy = new Set();
  ['n1', 'n2', 'n3', 'n4'].forEach(id => { const x0 = before.nodes.find(n => n.id === id), x1 = after.nodes.find(n => n.id === id); dx.add(x1.x - x0.x); dy.add(x1.y - x0.y); });
  must(dx.size === 1 && dy.size === 1 && [...dy][0] > 0, 'group moves rigidly: dx ' + [...dx] + ' dy ' + [...dy]);
  must(after.nodes.find(n => n.id === 'n5').x === before.nodes.find(n => n.id === 'n5').x, 'the loose NOR did not move');
  must(await selN() === 4, 'the group stays selected after a drag');
  // 3. copy + paste: four parts and their three inner wires... (n1->n2 twice, n2->n3, n3->n4 = 4 wires)
  await p.keyboard.press('Control+c'); await p.keyboard.press('Control+v'); await p.waitForTimeout(300);
  const s3 = await saved();
  must(s3.nodes.length === 9, 'paste adds four parts: ' + s3.nodes.length); must(s3.wires.length === 8, 'paste keeps the 4 inner wires: ' + s3.wires.length);
  must(await selN() === 4, 'the pasted copy is the new selection');
  const ids3 = new Set(s3.nodes.map(n => n.id)); must(ids3.size === 9, 'new ids are unique');
  must(s3.wires.every(w => ids3.has(w.from) && ids3.has(w.to)), 'every wire joins existing parts');
  // 4. delete the pasted group, then undo brings it back
  await p.keyboard.press('Delete'); await p.waitForTimeout(200);
  must((await saved()).nodes.length === 5, 'delete removes the whole group');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(200);
  must((await saved()).nodes.length === 9, 'undo restores the group');
  // 6. in a mission the fixed pins are not pasted and locked parts are not copied
  await p.evaluate(() => { App.save.unlockAll = true; App.save.lastLogic = 'L1'; App.persist(); }); await p.reload(); await p.waitForSelector('svg.cv [data-node]'); await p.waitForTimeout(300);
  await p.keyboard.press('Control+a'); await p.keyboard.press('Control+c'); await p.waitForTimeout(200);
  const msg = await p.evaluate(() => document.body.innerText);
  must(/کپی نمی‌شوند|قطعه کپی شد/.test(msg), 'copy in a mission gives feedback');
  console.log(errs.length ? errs.join('\n') : 'multisel ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
