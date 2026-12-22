'use strict';
// Build and run a circuit with the KEYBOARD ONLY on the board (palette buttons are native buttons): IN -> NOT -> OUT.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(300);
  await p.evaluate(() => { window.App.lang = 'en'; window.App.setTab('logic'); }); await p.waitForTimeout(200);
  await p.evaluate(() => { const b = [...document.querySelectorAll('.mitem')].find(x => /🧪/.test(x.textContent)); b && b.click(); }); await p.waitForTimeout(200);
  const addBtn = async re => p.evaluate(src => { const r = new RegExp(src); const x = [...document.querySelectorAll('.pal button')].find(y => r.test(y.textContent.trim())); if (x) { x.click(); return true; } return false; }, re);
  for (const re of ['^\\+ Switch$', '^NOT$', '^\\+ LED$']) { if (!(await addBtn(re))) errs.push('palette button not found: ' + re); }
  await p.waitForTimeout(200);
  const state = () => p.evaluate(() => { const L = window.__LL || null; return null; });
  const info = () => p.evaluate(() => { const svg = document.querySelector('svg.cv'); return { nodes: [...svg.querySelectorAll('[data-node]')].length, wires: svg.querySelectorAll('.wire:not(.sel)').length, wireHit: svg.querySelectorAll('[data-wire]').length, sel: [...svg.querySelectorAll('.node.sel')].length, live: (document.querySelector('[data-announcer]') || {}).textContent }; });
  let i = await info(); if (i.nodes !== 3) errs.push('expected 3 parts, got ' + i.nodes);
  // focus the board with the keyboard model: focus() is what Tab does
  await p.evaluate(() => document.querySelector('svg.cv').focus());
  const focused = await p.evaluate(() => document.activeElement && document.activeElement.tagName.toLowerCase() === 'svg' && document.activeElement.getAttribute('tabindex') === '0');
  if (!focused) errs.push('board is not focusable');
  const key = async k => { await p.keyboard.press(k); await p.waitForTimeout(80); };
  // nodes sorted by x: the palette places them left-to-right in creation order? find which one is IN / NOT / OUT by walking with ]
  const wireFrom = async (fromRe, toRe) => {
    // select the part whose announcement matches fromRe
    for (let n = 0; n < 8; n++) { await key(']'); const t = (await info()).live || ''; if (new RegExp(fromRe).test(t)) break; }
    await key('w');
    for (let n = 0; n < 8; n++) { const t = (await info()).live || ''; if (new RegExp(toRe).test(t)) break; await key(']'); }
    await key('Enter');
  };
  await wireFrom('IN', 'NOT'); i = await info(); if (i.wireHit !== 1) errs.push('IN->NOT not wired, wires=' + i.wireHit + ' live=' + i.live);
  await wireFrom('NOT', 'OUT'); i = await info(); if (i.wireHit !== 2) errs.push('NOT->OUT not wired, wires=' + i.wireHit + ' live=' + i.live);
  // flip the switch with Enter: the output lamp must change
  const lamp = () => p.evaluate(() => { const s = document.querySelector('svg.cv'); return s.querySelectorAll('.lampon').length; });
  const before = await lamp();
  for (let n = 0; n < 8; n++) { await key(']'); if (/IN/.test((await info()).live || '') && !/NOT/.test((await info()).live || '')) break; }
  await key('Enter'); const after = await lamp();
  if (before === after) errs.push('Enter did not flip the switch (lamp ' + before + '->' + after + ')');
  // arrows move the selected part; Ctrl+Z puts it back
  const pos = () => p.evaluate(() => { const g = document.querySelector('svg.cv .node.sel'); return g ? g.getAttribute('transform') : null; });
  const p0 = await pos(); await key('ArrowRight'); await key('ArrowRight'); const p1 = await pos();
  if (!p0 || p0 === p1) errs.push('arrows did not move the part: ' + p0 + ' -> ' + p1);
  await p.waitForTimeout(700); await key('Control+z'); const p2 = await pos();
  if (p2 !== p0 && p2 !== null) errs.push('undo did not restore position: ' + p0 + ' vs ' + p2);
  // select a wire with e, delete it
  await p.evaluate(() => document.querySelector('svg.cv').focus());
  await key('e'); await key('Delete'); i = await info(); if (i.wireHit !== 1) errs.push('wire not deleted via keyboard, wires=' + i.wireHit);
  // Esc cancels wiring, ? announces help
  await key('Escape'); await key('?'); const help = (await info()).live || ''; if (!/Keyboard help/.test(help)) errs.push('? did not announce help: ' + help);
  console.log(errs.length ? errs.join('\n') : 'boardkeys ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
