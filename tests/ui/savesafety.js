'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const X = '<img src=x onerror="window.__pwn=1">';
  const bad = { logicNull: { logic: null }, cpuNull: { cpu: null, logic: {} }, allNull: { logic: null, cpu: null, cfg: null }, logicStr: { logic: 'x' }, cpuArr: { cpu: [1, 2], logic: {} },
    langXss: { logic: {}, lang: X, tab: X }, blocksStr: { logic: {}, blocks: X }, researchStr: { logic: {}, research: { events: 'x', on: true } } };
  for (const k in bad) {
    const ctx = await b.newContext({ viewport: { width: 1100, height: 800 } }); const p = await ctx.newPage(); const pe = [];
    p.on('pageerror', e => pe.push(e.message.slice(0, 80)));
    await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(250);
    await p.evaluate(o => window.App.importSave(JSON.stringify(o)), bad[k]); await p.waitForTimeout(700);
    await p.reload(); await p.waitForTimeout(600);
    const n = await p.evaluate(() => document.querySelectorAll('button').length), pwn = await p.evaluate(() => window.__pwn || 0);
    if (n < 15) errs.push(k + ': app did not come back (' + n + ' buttons) ' + pe[0]);
    if (pe.length) errs.push(k + ': page error ' + pe[0]);
    if (pwn) errs.push(k + ': script ran');
    // and the game must still be playable after the bad import: open a logic mission
    const ok = await p.evaluate(() => { try { window.App.setTab('logic'); return document.querySelectorAll('button').length > 15; } catch (e) { return false; } });
    if (!ok) errs.push(k + ': logic tab broken');
    await ctx.close();
  }
  console.log(errs.length ? errs.join('\n') : 'savesafety ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
