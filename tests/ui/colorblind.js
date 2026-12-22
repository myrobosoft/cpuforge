'use strict';
// Colour-blind mode: a setting that adds a pattern cue (dotted/thin = 0, solid/thick = 1) on top of colour.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
const { REF, build } = require(ROOT + '/tests/ref_logic.js');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = []; const must = (c, m) => { if (!c) errs.push(m); };
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa');
  const { c } = build('L2', REF.L2);
  await p.evaluate((c) => { App.save.tourSeen = { logic: true, cpu: true }; App.save.unlockAll = true; App.save.circuits.L2 = c; App.save.lastLogic = 'L2'; App.persist(); App.setTab('logic'); }, c);
  await p.waitForSelector('svg.cv .wire'); await p.waitForTimeout(300);
  const style = () => p.evaluate(() => { const o = {}; const w = [...document.querySelectorAll('svg.cv .wire')]; const on = w.find(x => x.classList.contains('on')), off = w.find(x => !x.classList.contains('on') && !x.classList.contains('sel'));
    const cs = (e) => e ? { dash: getComputedStyle(e).strokeDasharray, width: parseFloat(getComputedStyle(e).strokeWidth), stroke: getComputedStyle(e).stroke } : null; return { on: cs(on), off: cs(off), cb: document.documentElement.classList.contains('cb') }; });
  const s0 = await style(); must(!s0.cb, 'off by default');
  await p.click('details.cfg > summary'); await p.click('[data-cb]'); await p.waitForTimeout(400);
  const s1 = await style(); must(s1.cb, 'class cb is set');
  if (s1.off) must(s1.off.dash !== 'none' && s1.off.width < 2, 'dead wire is dotted and thin: ' + JSON.stringify(s1.off));
  if (s1.on) must(s1.on.dash === 'none' && s1.on.width > 3.5, 'live wire is solid and thick: ' + JSON.stringify(s1.on));
  must(s1.on && s1.off, 'both a live and a dead wire were checked: ' + JSON.stringify(s1));
  must(await p.evaluate(() => App.save.cb) === true, 'saved');
  await p.reload(); await p.waitForTimeout(400); must(await p.evaluate(() => document.documentElement.classList.contains('cb')), 'persists after reload');
  await p.screenshot({ path: '/tmp/claude-0/-home-claude/f4733299-92f6-50fb-bf90-95daef05cc3d/scratchpad/cb_on.png' });
  console.log(errs.length ? errs.join('\n') : 'colorblind ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
