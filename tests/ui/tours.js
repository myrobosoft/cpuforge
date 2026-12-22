'use strict';
// Every lab with a task has a guided tour: a first-visit banner, a start button in the help, and every
// step must find its target element (the tour silently skips a missing one, which would hide a rotten step).
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
const TOURS = { plc: 'plc', robot: 'robot', mach: 'mach', chal: 'chal', contest: 'contest', console: 'console', chip8: 'chip8', cluster: 'cluster', computer: 'computer' };
(async () => {
  const b = await chromium.launch(), errs = [];
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  for (const lang of ['fa', 'en']) {
    const ctx = await b.newContext({ viewport: { width: 1300, height: 1000 } }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
    // seed the save once (an init script that re-seeds on every load can race with the page's own save)
    await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=plc'); await p.evaluate(l => localStorage.setItem('cpuforge.v1', JSON.stringify({ lang: l, unlockAll: true })), lang);
    for (const tab of Object.keys(TOURS)) {
      await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=' + tab); await p.waitForTimeout(500);
      must(await p.locator('[data-tour-banner] button.primary').count() === 1, lang + ' ' + tab + ': first-visit banner with a tour button');
      await p.click('[data-tour-banner] button.primary'); await p.waitForTimeout(400);
      let n = 0, seen = 0, shown = 0;
      for (;;) {
        must(await p.locator('.tour .tour-card').count() === 1, lang + ' ' + tab + ': card on step ' + (n + 1));
        const lab = await p.locator('.tour-card .dim').first().textContent(); const m = /(\d+) \/ (\d+)/.exec(lab); if (m) { n = +m[1]; seen = +m[2]; } shown++;
        const last = await p.locator('.tour-card button.primary').textContent(); await p.click('.tour-card button.primary'); await p.waitForTimeout(60);
        if (!(await p.locator('.tour').count())) break; if (n > 20) { errs.push('FAIL runaway tour ' + tab); break; }
      }
      must(shown === seen, lang + ' ' + tab + ': every step found its target (showed ' + shown + ' of ' + seen + ')');
      must(seen >= 4, lang + ' ' + tab + ': at least 4 steps (' + seen + ')');
      await p.waitForTimeout(350); // the save is debounced (200 ms); a real player is never this fast
      await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=' + tab); await p.waitForTimeout(400);
      must(await p.locator('[data-tour-banner]').count() === 0, lang + ' ' + tab + ': banner gone after the tour');
    }
    await ctx.close();
  }
  // "No thanks" is remembered too, and the help can start any tour again
  const c2 = await b.newContext({ viewport: { width: 1300, height: 1000 } }), q = await c2.newPage();
  q.on('pageerror', e => errs.push(String(e)));
  await q.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=plc'); await q.waitForTimeout(400);
  await q.click('[data-tour-banner] button.ghost'); await q.waitForTimeout(200);
  await q.reload(); await q.waitForTimeout(400); must(await q.locator('[data-tour-banner]').count() === 0, 'No thanks is remembered');
  await q.click('[data-help]'); await q.waitForTimeout(300);
  must(await q.locator('[data-tour-go]').count() === Object.keys(TOURS).length, 'the help lists a tour for every lab');
  await q.click('[data-tour-go="robot"]'); await q.waitForTimeout(500);
  must(await q.locator('.tour .tour-card').count() === 1 && (await q.evaluate(() => App.tab)) === 'robot', 'a tour started from the help switches to its tab');
  console.log(errs.length ? errs.join('\n') : 'tours ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
