'use strict';
// Every gate has its own standard symbol (board, breadboard chip and palette button), and the pins did not move.
const ROOT = require('path').resolve(__dirname, '..', '..');
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ ...devices['Pixel 7'] })).newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const must = (c, m) => { if (!c) errs.push(m); };
  await p.goto('file://' + ROOT + '/dist/index.html');
  const types = ['NOT', 'AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'];
  await p.evaluate((types) => {
    App.save.seen = true; App.save.tourSeen = new Proxy({}, { get: () => true });
    App.save.circuits.sandbox = { seq: 20, nodes: types.map((y, i) => ({ id: 'n' + i, type: y, x: 40 + (i % 4) * 120, y: 40 + Math.floor(i / 4) * 100 })), wires: [] };
    App.persist(); App.setTab('logic');
  }, types);
  await p.locator('.mitem').first().evaluate((x) => x.click()); await p.waitForTimeout(400);
  const shapes = () => p.evaluate(() => [...document.querySelectorAll('svg.cv [data-node]')].map((n) => {
    const g = n.querySelector('path[data-gate]'); return g ? g.getAttribute('data-gate') + '|' + g.getAttribute('d') + '|' + !!n.querySelector('.bubble') + '|' + n.querySelectorAll('path.lead').length : '';
  }));
  for (const bread of [false, true]) {
    if (bread) { await p.locator('[data-bread]').tap(); await p.waitForTimeout(300); }
    const s = await shapes(), where = bread ? 'chip' : 'board';
    must(s.length === 7 && s.every(Boolean), where + ': every gate draws a symbol');
    must(new Set(s.map((x) => x.split('|').slice(1).join('|'))).size === 7, where + ': all seven symbols differ');
    must(s.filter((x) => x.split('|')[2] === 'true').map((x) => x.split('|')[0]).join() === 'NOT,NAND,NOR,XNOR', where + ': the inverting gates have a bubble');
  }
  must(await p.locator('svg.palsym').count() === 7, 'palette buttons show the symbol too');
  const pin = await p.evaluate(() => { const c = document.querySelector('[data-in="n1:0"]'); return [c.getAttribute('cx'), c.getAttribute('cy')]; });
  must(Number(pin[0]) === 160 && Math.abs(Number(pin[1]) - (40 + 50 / 3)) < 0.01, 'pin positions unchanged: ' + pin);
  console.log(errs.length ? errs.join('\n') : 'symbols ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
