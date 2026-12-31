'use strict';
// Code with pictures: build a program by tapping, run it, win, move on; mistakes; boxes; undo; progress survives a reload.
const ROOT = require('path').resolve(__dirname, '..', '..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [];
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  for (const lang of ['fa', 'en']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await p.goto('file://' + ROOT + '/dist/index.html?lang=' + lang); await p.waitForTimeout(400);
    await p.locator('button[data-tab="icons"], [data-hub="icons"], [data-menu="icons"]').first().tap().catch(() => p.evaluate(() => App.setTab('icons')));
    const msg = p.locator('.ic-msg'), tap = s => p.locator(s).first().tap();
    const bot = () => p.locator('[data-ic-bot]').getAttribute('data-ic-bot');
    await p.waitForSelector('[data-ic-name="I1"]');
    must(await p.locator('[data-ic-level="I2"]').isDisabled(), 'level 2 is locked at first');
    await tap('[data-ic-run]'); must((await msg.innerText()).length > 3, 'running an empty program explains itself');
    // wrong: turn, then walk into the rock
    await tap('[data-ic-add="F"]'); await tap('[data-ic-run]'); await p.waitForSelector('.ic-msg.no', { timeout: 5000 });
    must(await bot() === '1,0,0', 'walked one square ' + await bot());
    await tap('[data-ic-add="F"]'); await tap('[data-ic-add="F"]');
    must(await p.locator('[data-ic-list="main"] > [data-ic-op]').count() === 3, 'three orders in the program');
    await tap('[data-ic-step]'); must(await p.locator('.ic-now').count() === 1, 'the running order is highlighted');
    await tap('[data-ic-run]'); await p.waitForSelector('.ic-msg.ok', { timeout: 5000 });
    must((await msg.innerText()).includes('★★★'), 'three stars for the short answer');
    await tap('[data-ic-next="I2"]'); await p.waitForSelector('[data-ic-name="I2"]');
    // boxes: repeat with a chosen number, remove, undo
    await p.evaluate(() => { App.save.unlockAll = true; App.persist(); App.setTab('icons'); });
    await tap('[data-ic-level="I7"]'); await tap('[data-ic-add="rep"]'); await tap('[data-ic-add="F"]');
    must(await p.locator('[data-ic-list="0.b."] > [data-ic-op="F"]').count() === 1, 'the new order goes into the open box');
    for (let i = 0; i < 5; i++) await tap('[data-ic-n]');
    must(await p.locator('[data-ic-n]').getAttribute('data-ic-n') === '7', 'repeat number goes up');
    await tap('[data-ic-del="0"]'); must(await p.locator('[data-ic-n]').count() === 0, 'box removed');
    await tap('[data-ic-undo]'); must(await p.locator('[data-ic-n="7"]').count() === 1, 'undo brings it back');
    await tap('[data-ic-speed]'); await tap('[data-ic-run]'); await p.waitForSelector('.ic-msg.ok', { timeout: 8000 });
    // every level's own answer can be loaded and runs to a win on the screen
    const ids = await p.evaluate(() => IconCode.LEVELS.map(l => l.id));
    for (const id of ids) {
      await tap('[data-ic-level="' + id + '"]'); await tap('[data-ic-hint]'); await tap('[data-ic-solve]'); await tap('[data-ic-run]');
      await p.waitForSelector('.ic-msg.ok, .ic-msg.no', { timeout: 15000 });
      must(await p.locator('.ic-msg.ok').count() === 1, lang + ' ' + id + ' solves');
      must(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, lang + ' ' + id + ' fits the phone');
    }
    await p.waitForTimeout(500); await p.reload(); await p.waitForSelector('[data-ic-name]');
    must(await p.locator('[data-ic-level].done').count() === ids.length, 'stars are remembered');
    await tap('[data-ic-level="I7"]'); must(await p.locator('[data-ic-n="7"]').count() === 1 || await p.locator('[data-ic-n]').count() >= 1, 'the program is remembered');
    await tap('button:has-text("❓")'); must(await p.locator('.mnav button.on[data-id="icons"]').count() === 1, 'help opens on this game');
    await ctx.close();
  }
  console.log(errs.length ? errs.join('\n') : 'icon code ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
