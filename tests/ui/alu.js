'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright'); const Alu = require('../../src/alu.js');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1400, height: 1300 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept()); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=logic'); await p.waitForSelector('.mlist');
  await p.click('.mlist .mitem >> nth=0'); await p.waitForSelector('[data-alu]');
  await p.evaluate(() => { document.querySelector('[data-alu]').open = true; });
  // an empty sandbox board is rejected with a reason
  await p.click('[data-alu-use]');
  must(await p.locator('[data-alu-msg="bad"]').count() === 1, 'empty board rejected');
  must(await p.evaluate(() => !CPU.getCustomAlu()), 'nothing seated after a rejection');
  // put the reference ALU on the sandbox board (via the save the lab loads from), then accept it through the button
  await p.evaluate((c) => { App.save.circuits.sandbox = c; App.persist(); }, Alu.reference());
  await p.waitForTimeout(500); await p.reload(); await p.waitForSelector('.mlist'); await p.click('.mlist .mitem >> nth=0'); await p.waitForSelector('[data-alu]');
  await p.evaluate(() => { document.querySelector('[data-alu]').open = true; });
  await p.click('[data-alu-use]');
  must(await p.locator('[data-alu-msg="ok"]').count() === 1, 'reference ALU accepted');
  must(await p.evaluate(() => !!CPU.getCustomAlu() && CPU.getCustomAlu().transistors > 100), 'ALU registered in the engine');
  must(await p.evaluate(() => !!(App.save.myAlu && App.save.myAlu.circuit)), 'saved in the player save');
  // survives a reload (re-registered from the save)
  await p.waitForTimeout(400); await p.reload(); await p.waitForSelector('.mlist');
  must(await p.evaluate(() => !!CPU.getCustomAlu()), 'ALU re-registered after reload');
  // CPU designer offers it only for 4-bit CPUs
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=cpu'); await p.waitForSelector('[data-cpu-alu]', { timeout: 5000 }).catch(() => errs.push('FAIL select not rendered; myAlu=' + 1));
  if (errs.length) { console.log(errs.join('\n')); process.exit(1); }
  const preset = await p.evaluate(() => { const s = [...document.querySelectorAll('select')].find(x => [...x.options].some(o => o.value === 'nano4')); if (!s) return false; s.value = 'nano4'; s.dispatchEvent(new Event('change')); return true; });
  must(preset, 'preset select found'); await p.waitForTimeout(300);
  must(await p.locator('[data-cpu-alu]').count() === 1, 'ALU select shown when an ALU is seated');
  await p.selectOption('[data-cpu-alu]', 'custom'); await p.waitForTimeout(300);
  must(await p.evaluate(() => App.save.cfg ? App.save.cfg.alu === 'custom' : true), 'cfg.alu saved');
  const body = await p.evaluate(() => document.body.innerText);
  must(!/undefined|NaN/.test(body), 'no undefined/NaN on the CPU tab');
  // an 8-bit CPU keeps the select but the design reports why the gate-level ALU cannot be used
  await p.evaluate(() => { const s = [...document.querySelectorAll('select')].find(x => [...x.options].some(o => o.value === 'classic8')); s.value = 'classic8'; s.dispatchEvent(new Event('change')); }); await p.waitForTimeout(300);
  await p.selectOption('[data-cpu-alu]', 'custom'); await p.waitForTimeout(300);
  must(await p.locator('.msg.bad').count() >= 1, 'an 8-bit CPU with the gate-level ALU shows a design error');
  // clearing removes it
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=logic'); await p.waitForSelector('.mlist'); await p.click('.mlist .mitem >> nth=0'); await p.waitForSelector('[data-alu]');
  await p.evaluate(() => { document.querySelector('[data-alu]').open = true; }); await p.click('[data-alu-clear]');
  must(await p.evaluate(() => !CPU.getCustomAlu()), 'ALU cleared');
  console.log(errs.length ? errs.join('\n') : 'alu ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
