'use strict';
// Real touch events (CDP) on an iPhone-sized screen: add a gate, wire IN -> gate by dragging, check the wire exists.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices['iPhone 13'] }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const drag = async (a, c) => { await touch('touchStart', a.x, a.y); for (let i = 1; i <= 8; i++) await touch('touchMove', a.x + (c.x - a.x) * i / 8, a.y + (c.y - a.y) * i / 8); await touch('touchEnd'); };
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=logic'); await p.waitForSelector('svg.cv');
  await p.evaluate(() => { App.save.seen = true; });
  await p.locator('.mitem').nth(2).click();                       // L1
  await p.locator('.lesson > summary').click().catch(() => {});   // collapse lesson if open
  const fit = await p.evaluate(() => { const c = document.querySelector('.cvwrap'); return [c.scrollWidth, c.clientWidth]; });
  // a phone starts with the circuit as large as the width allows: every switch, lamp and part is inside the visible box at first
  const vis = await p.evaluate(() => { const w = document.querySelector('.cvwrap').getBoundingClientRect(); return [...document.querySelectorAll('svg.cv [data-node]')].map(n => { const r = n.getBoundingClientRect(); return r.left >= w.left - 1 && r.right <= w.right + 1; }); });
  if (!vis.length || !vis.every(Boolean)) errs.push('on a phone every part of a fresh board must be in view at first ' + JSON.stringify(vis));
  await p.locator('.zoombar button:has-text("🔍+")').tap(); await p.locator('.zoombar button:has-text("🔍+")').tap();   // zoom in on purpose: panning must work then
  const w = await p.evaluate(() => { const c = document.querySelector('.cvwrap'); return [c.scrollWidth, c.clientWidth]; });
  if (!(w[0] > w[1])) errs.push('canvas not zoomed/scrollable ' + w);
  await p.locator('.pal button:text-is("AND")').tap();
  await p.locator('svg.cv').scrollIntoViewIfNeeded();
  const pt = async s => { const r = await p.locator(s).first().boundingBox(); return r && { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  const src = await pt('[data-out]'), dst = await pt('[data-in]');
  await p.evaluate(() => { document.querySelector('[data-out]').scrollIntoView({ inline: 'start', block: 'nearest' }); });
  const all = async (s) => p.evaluate((q) => [...document.querySelectorAll(q)].map(e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, id: e.getAttribute('data-in') || e.getAttribute('data-out') }; }), s);
  // find the IN node's output port that is on screen; start there
  const outs = (await all('[data-out]')).filter(o => o.x > 5 && o.x < 385);
  const before = await p.evaluate(() => document.querySelectorAll('.wire').length);
  await p.evaluate(() => { window.__ev = []; ['pointerdown','pointermove','pointercancel','pointerup'].forEach(t => document.addEventListener(t, e => window.__ev.push(t + ':' + (e.target.getAttribute && (e.target.getAttribute('data-out') || e.target.tagName))), true)); });
  const a = outs[0]; await touch('touchStart', a.x, a.y); await touch('touchMove', a.x + 30, a.y); console.log(await p.evaluate(() => window.__ev.join(' ')), 'dbg after start: wiring path', await p.evaluate(() => [document.querySelectorAll('path.wire.sel').length, document.querySelector('.cvwrap').scrollLeft, document.querySelector('.cvwrap').scrollWidth]));
  for (let i = 0; i < 40; i++) await touch('touchMove', 380, a.y);   // hold at right edge -> board auto-scrolls
  const ins = (await all('[data-in]'));
  const d = ins.find(i => i.x > 5 && i.x < 385) || ins[0];
  for (let i = 1; i <= 6; i++) await touch('touchMove', 380 + (d.x - 383) * i / 6, a.y + (d.y - a.y) * i / 6);
  const d3 = (await all('[data-in]')).find(i => i.id === 'n4:0'); for (let i = 0; i < 3; i++) await touch('touchMove', d3.x, d3.y);
  console.log('final', JSON.stringify(d3), await p.evaluate(() => window.__ev.slice(-3).join(' ')));
  await touch('touchEnd');
  const after = await p.evaluate(() => document.querySelectorAll('.wire').length);
  const s2 = a, d2 = d;
  console.log('wires', before, '->', after, 'src', JSON.stringify(s2), 'dst', JSON.stringify(d2));
  if (after <= before) errs.push('touch wiring did not create a wire');
  console.log(errs.join('\n') || 'TOUCH OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
