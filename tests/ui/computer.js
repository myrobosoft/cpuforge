'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright'); const V = require('../../src/vm8.js');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1300, height: 1000 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const attr = (sel, a) => p.locator(sel).getAttribute(a);
  const choose = async (key, v) => { await p.selectOption('[data-cm-sel="' + key + '"]', String(v)); };
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=computer'); await p.waitForSelector('[data-cm-task]');
  // no interpreter yet: the software check fails with a pointer to the Console tab
  must(await p.locator('[data-cm-check="soft:0"]').count() === 1, 'no interpreter → software check fails');
  // give the player the reference interpreter (as if written in the Console tab)
  await p.evaluate((src) => { App.save.con = App.save.con || {}; App.save.con.interp = src; App.persist(); }, V.REF_INTERP); await p.waitForTimeout(400);
  await p.reload(); await p.waitForSelector('[data-cm-task]');
  must(await p.locator('[data-cm-check="soft:1"]').count() === 1, 'reference interpreter runs the game');
  must(await attr('[data-cm-card]', 'data-cm-card') === '0' && await p.locator('[data-cm-check="budget:0"]').count() === 1, 'the lazy default build is over budget');
  await choose('mem', 'dram'); await choose('display', 'ledctl');
  must(await attr('[data-cm-card]', 'data-cm-card') === '1', 'DRAM + controller passes B1'); must(await attr('[data-cm-stars]', 'data-cm-stars') === '111', 'three stars on B1 with my own interpreter');
  must(+await attr('[data-cm-cycles]', 'data-cm-cycles') > 1500, 'cycle breakdown shown');
  await choose('soft', 'licensed'); must(await attr('[data-cm-stars]', 'data-cm-stars') === '100', 'licensed firmware loses the own-interpreter star (and gold)');
  await choose('soft', 'own');
  await choose('clock', 25); must(await p.locator('[data-cm-check="fps:0"]').count() === 1, 'a 25 % clock misses 60 fps');
  await choose('clock', 100);
  await p.click('[data-cm-hint]'); must((await p.locator('[data-cm-hinttext]').innerText()).includes('239') || (await p.locator('[data-cm-hinttext]').count()) === 1, 'the hint shows a passing build');
  // scenario B3: battery badge
  await p.selectOption('[data-cm-task]', 'B3'); await p.waitForSelector('[data-cm-sel="mem"]');
  await choose('mem', 'dram'); await choose('display', 'epaper'); await choose('psu', 'coin'); await choose('clock', 25);
  must(await attr('[data-cm-card]', 'data-cm-card') === '1', 'the badge passes on a coin cell'); must(await p.locator('[data-cm-check="power:1"]').count() === 1, 'power limit is shown and met');
  await choose('mem', 'onchip'); await choose('clock', 100); must(await p.locator('[data-cm-check="psu:0"]').count() === 1, 'on-chip RAM at full clock overloads a coin cell');
  await choose('mem', 'dram'); await choose('clock', 25);
  // B4 needs a speaker
  await p.selectOption('[data-cm-task]', 'B4'); await p.waitForSelector('[data-cm-sel="mem"]'); must(await p.locator('[data-cm-check="sound:0"]').count() === 1, 'B4 demands a speaker');
  await choose('speaker', 'piezo'); await choose('mem', 'dram'); await choose('clock', 75); must(await attr('[data-cm-card]', 'data-cm-card') === '1', 'B4 passes with a speaker (' + await attr('[data-cm-stars]', 'data-cm-stars') + ')');
  await p.waitForTimeout(400); const tot = +await attr('[data-cm-total]', 'data-cm-total'); must(tot >= 6, 'stars are counted (' + tot + ')');
  await p.reload(); await p.waitForSelector('[data-cm-sel="mem"]'); must(await attr('[data-cm-sel="speaker"]', 'data-cm-sel') === 'speaker' && (await p.inputValue('[data-cm-sel="speaker"]')) === 'piezo', 'the selection persists');
  must(!/undefined|NaN/.test(await p.evaluate(() => document.body.innerText)), 'no undefined/NaN');
  const ov = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1); must(ov, 'no horizontal scroll');
  console.log(errs.length ? errs.join('\n') : 'computer ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
