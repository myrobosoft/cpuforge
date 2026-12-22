'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 1000 } }); const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('dialog', d => d.accept());
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(300);
  await p.evaluate(() => { window.App.lang = 'en'; window.App.save.unlockAll = true; window.App.setTab('chip8'); }); await p.waitForTimeout(300);
  const open = async kind => p.evaluate(k => { const d = document.querySelector('[data-sprite-panel=' + k + ']'); d.open = true; return !!d; }, kind);
  if (!(await open('chip8'))) errs.push('no chip8 sprite panel');
  // ---- sprite mode: keyboard painting, text output, insert, load
  const out = () => p.evaluate(() => document.querySelector('[data-sp-out]').textContent);
  let t0 = await out(); if (!/sprite:\n  DB 0x18, 0x3C, 0x7E, 0xFF, 0xFF, 0x7E, 0x3C, 0x18/.test(t0)) errs.push('default sprite text wrong: ' + t0);
  await p.focus('[data-sp-grid]'); await p.keyboard.press('Space');               // toggles (0,0)
  let t1 = await out(); if (!/DB 0x98,/.test(t1)) errs.push('keyboard paint did not set pixel (0,0): ' + t1);
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Space');
  await p.locator('[data-sp-grid]').scrollIntoViewIfNeeded(); const box = await p.locator('[data-sp-grid]').boundingBox();                    // mouse: click pixel (7,7) = bottom right
  await p.mouse.click(box.x + box.width * (7.5 / 8), box.y + box.height * (7.5 / 8));
  let t2 = await out(); if (!/0x19\s*$/.test(t2.trim()) && !/0x19/.test(t2)) errs.push('mouse paint did not toggle pixel (7,7): ' + t2);
  await p.fill('[data-sp-name]', 'my ship'); if (!/^myship:/.test(await out())) errs.push('label not cleaned');
  await p.fill('[data-sp-rows]', '4'); await p.dispatchEvent('[data-sp-rows]', 'change'); if ((await out()).split('\n').length !== 2) errs.push('rows=4 should give one DB line: ' + await out());
  await p.click('[data-sp-insert]'); await p.waitForTimeout(200);
  const code = await p.evaluate(() => document.querySelector('[data-c8-code]').value);
  if (!/myship:\n  DB /.test(code)) errs.push('insert did not add the sprite to the program');
  const opts = await p.evaluate(() => [...document.querySelectorAll('[data-sp-pick] option')].map(o => o.textContent));
  if (!opts.some(o => /^myship \(4\)/.test(o))) errs.push('inserted sprite not offered for editing: ' + opts.join('|'));
  await p.click('[data-c8-apply]'); await p.waitForTimeout(150);
  if (await p.evaluate(() => !!document.querySelector('[data-c8-err]'))) errs.push('program with inserted sprite does not assemble');
  // ---- screen mode: paint two pixels, use as program, run, read the real screen
  await p.selectOption('[data-sp-mode]', 'screen'); await p.waitForTimeout(150);
  await p.locator('[data-sp-grid]').scrollIntoViewIfNeeded(); const sb = await p.locator('[data-sp-grid]').boundingBox();
  const px = (x, y) => [sb.x + sb.width * ((x + 0.5) / 64), sb.y + sb.height * ((y + 0.5) / 32)];
  for (const [x, y] of [[3, 2], [60, 29]]) { const [cx, cy] = px(x, y); await p.mouse.click(cx, cy); }
  const info = await p.textContent('[data-sp-info]'); if (!/2 chunks/.test(info)) errs.push('screen info wrong: ' + info);
  await p.click('[data-sp-use]'); await p.waitForTimeout(250);
  if (await p.evaluate(() => !!document.querySelector('[data-c8-err]'))) errs.push('painted screen program has an assembler error');
  for (let i = 0; i < 3; i++) { await p.click('[data-c8-step]'); }
  const lit = await p.evaluate(([a, b]) => { const cv = document.querySelector('[data-c8-canvas]'), c = cv.getContext('2d'), s = cv.width / 64; const f = (x, y) => { const d = c.getImageData(x * s + s / 2, y * s + s / 2, 1, 1).data; return d[1] > 150; }; return [f(3, 2), f(60, 29), f(4, 2), f(10, 10)]; }, [0, 0]);
  if (!(lit[0] && lit[1] && !lit[2] && !lit[3])) errs.push('screen painter result differs on the emulator: ' + JSON.stringify(lit));
  // ---- VM8 picture mode
  await p.evaluate(() => window.App.setTab('console')); await p.waitForTimeout(300);
  if (!(await open('vm8'))) errs.push('no vm8 panel');
  await p.focus('[data-sprite-panel=vm8] [data-sp-grid]'); await p.keyboard.press('Space'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Space');
  const vi = await p.textContent('[data-sprite-panel=vm8] [data-sp-info]'); if (!/2 pixels/.test(vi)) errs.push('vm8 meter wrong: ' + vi);
  await p.click('[data-sprite-panel=vm8] [data-sp-use]'); await p.waitForTimeout(200);
  const gcode = await p.evaluate(() => document.querySelector('[data-cn-gcode]').value); if (!/plot v0, v1/.test(gcode)) errs.push('vm8 program not written: ' + gcode.slice(0, 60));
  await p.click('[data-cn-gprev]'); await p.waitForTimeout(400);
  if (await p.evaluate(() => !!document.querySelector('[data-cn-gerr]'))) errs.push('vm8 picture program rejected');
  const vl = await p.evaluate(() => { const cv = document.querySelector('[data-cn-gcanvas]'), c = cv.getContext('2d'), s = cv.width / 16; const f = (x, y) => c.getImageData(x * s + s / 2, y * s + s / 2, 1, 1).data[1] > 150; return [f(0, 0), f(1, 1), f(2, 2), f(5, 5)]; });
  if (!(vl[0] && vl[1] && !vl[2] && !vl[3])) errs.push('vm8 picture differs on the console: ' + JSON.stringify(vl));
  // over budget: fill everything -> button disabled
  await p.evaluate(() => { const d = document.querySelector('[data-sprite-panel=vm8]'); [...d.querySelectorAll('button')].find(x => /Invert/.test(x.textContent)).click(); });
  const dis = await p.evaluate(() => document.querySelector('[data-sprite-panel=vm8] [data-sp-use]').disabled); if (!dis) errs.push('over-budget picture must disable "use"');
  console.log(errs.length ? errs.join('\n') : 'sprite ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
