'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright'); const B = require('../../src/bench.js');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1400, height: 1300 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept()); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=logic'); await p.waitForSelector('.mlist'); await p.click('.mlist .mitem >> nth=0'); await p.waitForSelector('[data-bench]');
  // build a XOR on the board via the synthesizer panel, then test it from the free bench
  await p.click('[data-sy-open]'); await p.click('[data-sy-preset="xor"]'); await p.click('[data-sy-build]'); await p.waitForTimeout(300);
  await p.click('[data-bn-open]'); await p.click('[data-bn-gen]'); const gen = await p.inputValue('[data-bn-script]'); must(/A=1 B=1\s+expect F=0/.test(gen), 'generated script from circuit: ' + gen);
  await p.click('[data-bn-run]'); must((await p.locator('[data-bn-summary]').getAttribute('data-bn-summary')) === '4/4', 'free bench passes 4/4');
  await p.fill('[data-bn-script]', 'A=1 B=0\nexpect F=0\nA=9'); await p.click('[data-bn-run]'); must(await p.locator('[data-bn-out] li').count() >= 1, 'syntax error listed');
  await p.fill('[data-bn-script]', 'A=1 B=0\nexpect F=0'); await p.click('[data-bn-run]'); must(await p.locator('[data-bn-check="fail"]').count() === 1, 'failing check shown');
  // bug hunt
  await p.selectOption('[data-bn-mode]', 'BH1');
  await p.fill('[data-bn-script]', 'A=1 B=0\nexpect S=1 C=0'); await p.click('[data-bn-run]'); const k1 = await p.locator('[data-bn-killed]').getAttribute('data-bn-killed'); must(/^\d+\/\d+$/.test(k1) && k1.split('/')[0] !== k1.split('/')[1], 'lazy bench misses bugs: ' + k1);
  await p.click('[data-bn-hint]'); must(await p.locator('[data-bn-hinttext]').count() === 1, 'hint shown');
  await p.fill('[data-bn-script]', 'A=1 B=0\nexpect S=0'); await p.click('[data-bn-run]'); must(await p.locator('[data-bn-reffail]').count() === 1, 'wrong expectation reported against the correct circuit');
  await p.fill('[data-bn-script]', B.generate(B.prepare('BH1').ref)); await p.click('[data-bn-run]'); const k2 = await p.locator('[data-bn-killed]').getAttribute('data-bn-killed'); must(k2.split('/')[0] === k2.split('/')[1], 'exhaustive bench catches everything: ' + k2);
  await p.waitForTimeout(300); await p.reload(); await p.waitForSelector('.mlist'); await p.click('.mlist .mitem >> nth=0'); await p.click('[data-bn-open]');
  must((await p.locator('[data-bn-mode] option[value="BH1"]').textContent()).includes('★'), 'stars persist in the mode list');
  await p.selectOption('[data-bn-mode]', 'BH4'); await p.fill('[data-bn-script]', 'X=1\nclk\nexpect Z=0'); await p.click('[data-bn-run]'); must(await p.locator('[data-bn-killed]').count() === 1, 'sequential mission runs');
  console.log(errs.length ? errs.join('\n') : 'bench ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
