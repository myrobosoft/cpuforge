'use strict';
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = []; const must = (c, m) => { if (!c) errs.push(m); };
  const ctx = await b.newContext({ ...devices['iPhone 13'] }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push('pageerror ' + String(e).slice(0, 120)));
  await p.goto('file://' + require('path').resolve(__dirname, '../../dist/index.html?lang=fa')); await p.waitForTimeout(300);
  await p.goto('file://' + require('path').resolve(__dirname, '../../dist/index.html?lang=fa') + '?tab=chal'); await p.waitForSelector('.chgrid');
  const C = require('../../src/challenges.js'), atk = C.LIST.filter(c => c.kind === 'attack')[0];
  await p.click(`.mitem[data-ch="${atk.id}"]`); await p.waitForSelector('[data-ch-in]');
  const mode = await p.getAttribute('[data-ch-in]', 'inputmode'); must(mode === 'text', 'inputmode must be text so the full keyboard (with comma) opens, got ' + mode);
  must(await p.locator('[data-comma]').count() >= 1, 'comma button present');
  await p.fill('[data-ch-in]', '7'); await p.locator('[data-comma]').first().click();
  must((await p.inputValue('[data-ch-in]')) === '7, ', 'comma button inserts ", " at the cursor');
  // Persian digits and the Arabic comma are accepted exactly like ASCII
  const norm = await p.evaluate(() => App.normDigits('۷، ۹۳٬ ٧'));
  must(norm === '7, 93, 7', 'normDigits: ' + norm);
  async function outFor(txt) { await p.fill('[data-ch-in]', txt); await p.click('[data-ch-run]'); await p.waitForTimeout(150); return p.evaluate(() => { const r = document.querySelector('[data-ch-res]') || {}; const o = r.querySelector && r.querySelector('code'); const cy = r.querySelector && r.querySelector('[data-cycles]'); return (o ? o.textContent : '') + '|' + (cy ? cy.textContent : ''); }); }
  const ascii = atk.solution.join(', '), fa = atk.solution.map(n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d])).join('، ');
  const a = await outFor(ascii), c = await outFor(fa);
  must(a && a === c, 'Persian digits give the same result as ASCII: [' + a.slice(0, 50) + '] vs [' + c.slice(0, 50) + ']');
  must(await p.locator(`[data-flag="${atk.flag}"]`).count() === 1, 'Persian-digit input wins the challenge (flag shown)');
  console.log(errs.length ? errs.join('\n') : 'numinput ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
