'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(300);
  await p.evaluate(() => { window.App.lang = 'en'; window.App.save.unlockAll = true; window.App.setTab('chip8'); }); await p.waitForTimeout(300);
  await p.selectOption('[data-c8-rom]', 'tetris'); await p.waitForTimeout(300);
  const ipf = await p.inputValue('[data-c8-ipf]'); if (ipf !== '100') errs.push('choosing Tetris should set the speed to 100, got ' + ipf);
  const box = await p.locator('[data-c8-canvas]').boundingBox(); const ratio = box.width / box.height; if (ratio < 1.9 || ratio > 2.1) errs.push('the CHIP-8 screen must be 2:1, got ' + ratio.toFixed(2));
  if (await p.evaluate(() => !!document.querySelector('[data-c8-err]'))) errs.push('Tetris source has an assembler error in the editor');
  await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(y => /Play|▶/.test(y.textContent)); x && x.click(); });
  await p.waitForTimeout(1800);
  const lit = () => p.evaluate(() => { const cv = document.querySelector('[data-c8-canvas]'), c = cv.getContext('2d'), s = cv.width / 64, px = (x, y) => c.getImageData(x * s + s / 2, y * s + s / 2, 1, 1).data[1] > 150; let n = 0, cells = []; for (let y = 0; y < 32; y++) for (let x = 22; x < 42; x++) if (px(x, y)) { n++; } return { walls: px(21, 5) && px(42, 5) && px(21, 30) && px(42, 30), board: n }; });
  // CHIP-8 sprites are XOR-drawn: between "erase" and "redraw" the falling piece is briefly not on screen, so look
  // again until the wanted picture shows up instead of trusting one frame (a busy machine hits that gap now and then)
  async function until(read, ok) { let v = await read(); for (let i = 0; i < 100 && !ok(v); i++) { await p.waitForTimeout(40); v = await read(); } return v; }
  const a = await until(lit, v => v.walls && v.board >= 8); if (!a.walls) errs.push('walls are not drawn'); if (a.board < 8) errs.push('no falling piece on screen (' + a.board + ' pixels)');
  // move the piece with the keyboard (pad key 4 = Q) and watch the picture change
  const snap = () => p.evaluate(() => { const cv = document.querySelector('[data-c8-canvas]'), c = cv.getContext('2d'), s = cv.width / 64; let xs = []; for (let y = 0; y < 32; y++) for (let x = 22; x < 42; x++) if (c.getImageData(x * s + s / 2, y * s + s / 2, 1, 1).data[1] > 150) xs.push(x); return Math.min.apply(null, xs); });
  const x0 = await until(snap, Number.isFinite); await p.keyboard.down('q'); const x1 = await until(snap, x => Number.isFinite(x) && x < x0); await p.keyboard.up('q');
  if (!(x1 < x0)) errs.push('pad key 4 (Q) did not move the piece left: ' + x0 + ' -> ' + x1);
  console.log(errs.length ? errs.join('\n') : 'tetris ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
