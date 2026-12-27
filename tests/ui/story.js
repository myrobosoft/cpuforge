'use strict';
// "Build your own computer": menu card, the board, the next mission opens, a finished chapter adds a part.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  for (const [lang, w] of [['en', 360], ['fa', 390]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 800 }, isMobile: true, hasTouch: true }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(String(e)));
    await p.goto('file://' + ROOT + '/dist/index.html?lang=' + lang); await p.waitForSelector('[data-menu-grid]');
    await p.evaluate(() => { App.save.seen = true; App.save.tourSeen = new Proxy({}, { get: () => true }); App.persist(); App.setTab('roadmap'); });
    await p.tap('[data-story-card="0"]');
    await p.waitForTimeout(900); await p.screenshot({ path: require('os').tmpdir() + '/story_new_' + lang + '.png' });
    must(await p.locator('[data-st-next="logic:T0"]').count() === 1 && await p.locator('[data-st-slot]').count() === 7, lang + ': starts at T0 with seven empty slots');
    must(await p.locator('[data-st-m="logic:S5"]').isDisabled(), lang + ': later missions are locked');
    await p.tap('[data-st-next]'); must(await p.evaluate(() => App.tab === 'logic' && App.curMission('logic') === 'T0'), lang + ': the next button opens the mission');
    await p.evaluate(() => { ['T0', 'L1', 'L1b', 'L1c', 'L1d'].forEach(id => App.save.logic[id] = { stars: 3 }); App.checkAch(); App.save.logic.L2 = { stars: 1 }; App.persist(); App.checkAch(); App.setTab('story'); });
    must(await p.locator('[data-st-slot=gates].built').count() === 1 && await p.locator('[data-st-count="1"]').count() === 1, lang + ': the finished chapter is a part');
    await p.waitForFunction(() => /🖥 /.test(document.body.innerText) && App.save.story.seen.gates, null, { timeout: 6000 }).catch(() => errs.push('FAIL ' + lang + ': no new-part notice'));
    must(await p.locator('[data-st-next="logic:L3"]').count() === 1, lang + ': then the adder');
    must(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1 && !/\{/.test(await p.locator('main').innerText()), lang + ': fits, no placeholders');
    await p.waitForTimeout(900); await p.screenshot({ path: require('os').tmpdir() + '/story_' + lang + '.png' });
    await p.evaluate(() => { Missions.LOGIC.forEach(m => App.save.logic[m.id] = { stars: 3 }); Missions.CPU.forEach(m => App.save.cpu[m.id] = { stars: 3 }); App.setTab('story'); });
    must(await p.locator('[data-st-done]').count() === 1 && await p.locator('[data-st-slot].built').count() === 7, lang + ': complete computer');
    await p.waitForTimeout(900); await p.screenshot({ path: require('os').tmpdir() + '/story_done_' + lang + '.png' });
    await ctx.close();
  }
  console.log(errs.length ? errs.join('\n') : 'story ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
