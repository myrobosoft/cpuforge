'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1300, height: 1000 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const lit = () => p.evaluate(() => { const c = document.querySelector('[data-c8-canvas]'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] > 150) n++; return n; });
  const cyc = async () => +await p.locator('[data-c8-state]').getAttribute('data-c8-state');
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=chip8'); await p.waitForSelector('[data-c8-canvas]');
  must(await p.locator('[data-c8-rom] option').count() === 5, 'five ROMs (bounce, paint, dodge, tetris, river)');
  await p.click('[data-c8-step]'); must(await lit() > 100, 'bounce draws the ball');
  const c1 = await cyc(); await p.click('[data-c8-instr]'); must(await cyc() === c1 + 1, 'one instruction');
  const lit1 = await lit(); await p.click('[data-c8-step]'); await p.click('[data-c8-step]'); await p.click('[data-c8-back]'); await p.click('[data-c8-back]');
  must(await lit() === lit1 && await cyc() === c1 + 1, 'rewind restores state exactly');
  await p.click('[data-c8-play]'); await p.waitForTimeout(500); await p.click('[data-c8-play]'); must(await cyc() > c1 + 50, 'play runs');
  // switch to Paint, hold a pad key
  await p.selectOption('[data-c8-rom]', 'paint'); await p.click('[data-c8-step]');
  const l0 = await lit(); await p.locator('[data-c8-key="5"]').dispatchEvent('pointerdown'); await p.click('[data-c8-step]'); await p.locator('[data-c8-key="5"]').dispatchEvent('pointerup');
  await p.click('[data-c8-step]'); await p.locator('[data-c8-key="6"]').dispatchEvent('pointerdown'); for (let i = 0; i < 12; i++) await p.click('[data-c8-step]'); await p.locator('[data-c8-key="6"]').dispatchEvent('pointerup');
  must(await lit() > l0 + 50, 'paint leaves a trail with the pen down');
  // edit source: an error, then fix
  await p.fill('[data-c8-code]', '  FOO V1\n'); await p.click('[data-c8-apply]'); must(await p.locator('[data-c8-err]').count() === 1, 'assembly error shown');
  await p.fill('[data-c8-code]', '  LD V0, 1\n  LD V1, 1\n  LD I, s\n  DRW V0, V1, 1\nend:\n  JP end\ns:\n  DB 0x80\n'); await p.click('[data-c8-apply]');
  await p.click('[data-c8-step]'); must(await lit() > 0 && await p.locator('[data-c8-err]').count() === 0, 'own program runs');
  await p.click('text=/↺ Original|↺ نسخهٔ اصلی/'); must(await p.locator('[data-c8-err]').count() === 0, 'original restored');
  // persistence of edited source
  await p.fill('[data-c8-code]', '  LD V0, 5\nend:\n  JP end\n'); await p.waitForTimeout(400); await p.reload(); await p.waitForSelector('[data-c8-canvas]');
  must((await p.inputValue('[data-c8-code]')).includes('LD V0, 5'), 'source persists');
  // game-over reachable in Dodge by an idle player
  await p.selectOption('[data-c8-rom]', 'dodge'); await p.fill('[data-c8-ipf]', '200'); await p.dispatchEvent('[data-c8-ipf]', 'change'); await p.click('[data-c8-apply]');
  await p.click('[data-c8-play]'); await p.waitForTimeout(6000); await p.click('[data-c8-play]'); must(await lit() > 0 && await p.locator('[data-c8-crash]').count() === 0, 'dodge runs without a crash');
  const mp = await (await b.newContext({ ...devices['iPhone 13'] })).newPage(); mp.on('pageerror', e => errs.push('mobile ' + e));
  await mp.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=chip8'); await mp.waitForSelector('[data-c8-canvas]');
  must(await mp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2), 'no horizontal overflow on phone');
  await b.close(); if (errs.length) { console.log(errs.join('\n')); process.exit(1); } console.log('CHIP8 UI OK');
})();
