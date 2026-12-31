'use strict';
// "Quick circuit": start, answer right and wrong, the clock runs out, the record is kept; a phone width fits.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  for (const [lang, w] of [['en', 360], ['fa', 390]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 780 }, isMobile: true, hasTouch: true }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(String(e)));
    await p.clock.install(); await p.goto('file://' + ROOT + '/dist/index.html?lang=' + lang); await p.waitForSelector('[data-menu-grid]');
    await p.evaluate(() => { App.save.seen = true; App.save.tourSeen = new Proxy({}, { get: () => true }); App.persist(); });
    await p.tap('[data-menu=quick]'); await p.tap('[data-qk-start]');
    // read the circuit off the screen and work the answer out independently of the game state
    const solve = () => p.evaluate(() => {
      const inputs = [...document.querySelectorAll('[data-qk-in]')].map(e => +e.getAttribute('data-qk-in'));
      return { inputs: inputs.length, gates: document.querySelectorAll('.qk-svg path.gate').length, label: document.querySelector('.qk-svg').getAttribute('aria-label') };
    });
    const answerOf = label => { const out = []; label.split('; ').forEach(part => { const [type, rest] = part.split(' of '); const a = rest.split(' and ').map(x => x.startsWith('gate ') ? out[+x.slice(5) - 1] : +x), [x, y] = a;
      out.push({ NOT: 1 - x, AND: x & y, OR: x | y, NAND: 1 - (x & y), NOR: 1 - (x | y), XOR: x ^ y, XNOR: 1 - (x ^ y) }[type]); }); return out[out.length - 1]; };
    // Persian screens show Persian digits
    const read = async k => +(await p.locator('[data-qk=' + k + ']').innerText()).replace(/[۰-۹]/g, c => c.charCodeAt(0) - 0x6F0);
    let maxGates = 0;
    for (let i = 0; i < 14; i++) { const q = await solve(); maxGates = Math.max(maxGates, q.gates); await p.tap('[data-qk-key="' + answerOf(q.label) + '"]'); }
    const score = (await read('score'));
    must(score >= 14 && maxGates === 3, lang + ': right answers score and the circuits grow (' + score + ', ' + maxGates + ' gates)');
    const fit = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, keys: [...document.querySelectorAll('.qk-key')].map(e => e.getBoundingClientRect()).map(r => [r.height, r.bottom]) , vh: innerHeight }));
    must(fit.over <= 1 && fit.keys.every(k => k[0] >= 60 && k[1] <= fit.vh), lang + ': fits, big keys on the first screen ' + JSON.stringify(fit));
    const t0 = (await read('time')); const q = await solve(); await p.tap('[data-qk-key="' + (1 - answerOf(q.label)) + '"]');
    must(t0 - (await read('time')) >= 2, lang + ': a wrong answer costs time');
    await p.clock.runFor(130000);
    must(await p.locator('[data-qk-card=over]').count() === 1, lang + ': the run ends');
    must(!/\{/.test(await p.locator('main').innerText()), lang + ': no unfilled placeholders');
    must((await read('best')) === score && await p.evaluate(() => App.save.quick.stars) >= 1, lang + ': record and stars are saved');
    await p.reload(); await p.waitForFunction(() => window.App && document.querySelector('main')); await p.evaluate(() => App.setTab('roadmap'));
    must((await p.locator('[data-menu=quick] .mstars').innerText()).includes('★'), lang + ': stars show on the menu after a reload');
    await ctx.close();
  }
  console.log(errs.length ? errs.join('\n') : 'quick ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
