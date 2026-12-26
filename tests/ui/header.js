'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = []; const must = (c, m) => { if (!c) errs.push(m); };
  for (const mode of ['desktop', 'phone']) {
    const ctx = await b.newContext(mode === 'phone' ? { ...devices['iPhone 13'] } : { viewport: { width: 1280, height: 800 } });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(mode + ' pageerror ' + e.message));
    await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(300);
    await p.evaluate(() => { App.save.tourSeen = { logic: true, cpu: true }; App.persist(); App.setTab('logic'); }); await p.waitForTimeout(300);
    const geo = await p.evaluate(() => {
      const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { t: b.top, l: b.left, r: b.right, b: b.bottom, w: b.width }; };
      return { header: r('header.top'), tools: r('.top-tools'), tabs: r('nav.tabs'), worlds: r('nav.worlds'), here: r('header.top .here'), brand: r('.brand'), vw: innerWidth, sw: document.documentElement.scrollWidth, pop: !!document.querySelector('.cfg-pop') && getComputedStyle(document.querySelector('.cfg-pop')).display };
    });
    must(geo.sw <= geo.vw + 1, mode + ' horizontal scroll');
    must(geo.tools.l >= 0 && geo.tools.r <= geo.vw + 1, mode + ' tools inside the viewport: ' + JSON.stringify(geo.tools));
    must(!geo.tabs && !geo.worlds && geo.here && geo.here.l >= 0 && geo.here.r <= geo.vw + 1, mode + ' one menu button and the lab name, no tab rows: ' + JSON.stringify(geo.here));
    must(geo.header.b - geo.header.t <= (mode === 'phone' ? 150 : 130), mode + ' header height ' + (geo.header.b - geo.header.t));
    if (mode === 'desktop') must(Math.abs(geo.tools.t - geo.brand.t) < 20, 'desktop: tools share the first row with the brand');
    // settings menu: closed, then holds unlock / colour-blind / calm / export / import / reset
    must(await p.locator('.cfg-pop button').first().isHidden(), mode + ' settings closed by default');
    await p.click('details.cfg > summary');
    must(await p.locator('.cfg-pop button:not([data-lang])').count() === 4 && await p.locator('.cfg-pop input[type=checkbox]').count() === 5, mode + ' menu content');
    const pop = await p.evaluate(() => { const b = document.querySelector('.cfg-pop').getBoundingClientRect(); return { l: b.left, r: b.right, vw: innerWidth }; });
    must(pop.l >= -1 && pop.r <= pop.vw + 1, mode + ' menu fully on screen ' + JSON.stringify(pop));
    await p.click('.cfg-pop input[type=checkbox] >> nth=0'); await p.waitForTimeout(400);
    must(await p.evaluate(() => App.save.unlockAll === true), mode + ' unlock toggle works');
    must(await p.locator('.cfg-pop button').first().isHidden(), mode + ' menu closes after the re-render');
    // language and sound live in ⚙ inside a lab; the first screen also shows the language button
    await p.click('details.cfg > summary');
    await p.click('[data-lang]'); await p.waitForTimeout(300); must(await p.evaluate(() => App.lang) === 'en', mode + ' language button');
    await p.click('details.cfg > summary');
    must((await p.locator('[data-lang]').innerText()).trim().endsWith('فا'), mode + ' language button shows the other language');
    await p.click('[data-mute]'); await p.waitForTimeout(200); must(await p.locator('[data-mute]').getAttribute('data-mute') === '1', mode + ' mute still works');
    await p.click('details.cfg > summary');
    await p.click('[data-help]'); await p.waitForSelector('.modal'); must(true, ''); await p.keyboard.press('Escape');
    // main menu and back
    if (await p.locator('[data-world=roadmap]').count()) await p.click('[data-world=roadmap]'); await p.waitForTimeout(300);
    must(await p.locator('[data-mworld=ctl] [data-menu]').count() === 3 && await p.locator('.here').count() === 0, mode + ' menu shows the control labs');
    if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/hdr_' + mode + '.png' });
    await ctx.close();
  }
  console.log(errs.length ? errs.join('\n') : 'header ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
