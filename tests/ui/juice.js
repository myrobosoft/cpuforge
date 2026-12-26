'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
const FAKE = () => { window.__osc = 0; window.__vib = 0; class Gain { constructor() { this.gain = { setValueAtTime() {}, exponentialRampToValueAtTime() {} }; } connect() {} }
  class Osc { constructor() { window.__osc++; this.frequency = {}; } connect() {} start() {} stop() {} }
  window.AudioContext = class { constructor() { this.currentTime = 0; this.state = 'running'; this.destination = {}; } createOscillator() { return new Osc(); } createGain() { return new Gain(); } resume() {} };
  navigator.vibrate = () => { window.__vib++; return true; }; };
(async () => {
  const b = await chromium.launch(), errs = [];
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  async function fresh(opts) { const ctx = await b.newContext(Object.assign({ viewport: { width: 1280, height: 900 } }, opts || {})); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text())); await p.addInitScript(FAKE); await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=plc'); await p.waitForSelector('[data-pl-code]'); return p; }
  let p = await fresh();
  // a real judge: P1 in Structured Text, 3 stars -> burst, sound, vibration
  await p.selectOption('[data-pl-lang]', 'st'); await p.waitForSelector('[data-pl-code]');
  await p.fill('[data-pl-code]', 'Q0 := (I0 OR Q0) AND NOT I1;\n');
  const osc0 = await p.evaluate(() => window.__osc);
  await p.click('[data-pl-judge]'); await p.waitForTimeout(300);
  must(await p.locator('.burst[data-burst="3"]').count() === 1, 'burst with three stars after the first full solve');
  must(/★/.test(await p.locator('.burst .winstars').innerText()), 'star banner shown');
  must(await p.evaluate(() => window.__osc) > osc0 + 2, 'win jingle played');
  must(await p.evaluate(() => window.__vib) >= 1, 'vibration requested');
  await p.waitForTimeout(1700); must(await p.locator('.burst').count() === 0, 'burst removes itself');
  // same result again: no new burst, only a small ok sound
  const o1 = await p.evaluate(() => window.__osc); await p.click('[data-pl-judge]'); await p.waitForTimeout(300);
  must(await p.locator('.burst').count() === 0, 'no burst when nothing improved'); must(await p.evaluate(() => window.__osc) > o1, 'small ok sound instead');
  // a failing program: fail sound, no burst
  await p.fill('[data-pl-code]', 'Q0 := I0;\n'); const o2 = await p.evaluate(() => window.__osc); await p.click('[data-pl-judge]'); await p.waitForTimeout(300);
  must(await p.locator('.burst').count() === 0, 'no burst on a failure'); must(await p.evaluate(() => window.__osc) > o2, 'fail sound');
  // mute: silent, saved, survives reload
  await p.click('[data-cfg] > summary'); await p.click('[data-mute]'); must(await p.locator('[data-mute]').getAttribute('data-mute') === '1', 'mute toggled'); must(!(await p.locator('[data-mute]').isChecked()), 'the sound box is unticked');
  const o3 = await p.evaluate(() => window.__osc); await p.evaluate(() => App.won(3, 0)); await p.waitForTimeout(100);
  must(await p.evaluate(() => window.__osc) === o3, 'no sound while muted'); must(await p.evaluate(() => window.__vib) >= 1 && await p.locator('.burst').count() === 1, 'burst still shown while muted (silent)');
  await p.waitForTimeout(600); await p.reload(); await p.waitForSelector('[data-mute]', { state: 'attached' }); must(await p.locator('[data-mute]').getAttribute('data-mute') === '1', 'mute persists after reload');
  await p.context().close();
  // reduced motion: no particles
  p = await fresh({ reducedMotion: 'reduce' }); await p.evaluate(() => App.won(3, 0)); await p.waitForTimeout(100); must(await p.locator('.burst').count() === 0, 'reduced motion: no burst');
  await p.context().close();
  // phone: the banner fits the screen
  const { devices } = require('playwright'); p = await fresh({ ...devices['iPhone 13'] }); await p.evaluate(() => App.won(3, 0)); await p.waitForTimeout(250);
  const box = await p.locator('.burst .winstars').boundingBox(); must(box && box.x >= 0 && box.x + box.width <= 390 + 1, 'banner fits a phone screen: ' + JSON.stringify(box));
  console.log(errs.length ? errs.join('\n') : 'juice ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
