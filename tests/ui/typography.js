'use strict';
// v2.56 visual polish: no literal backticks on screen (they become LTR <code> chips), no empty result box, no clipped select options.
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const p = await (await b.newContext({ viewport: { width: 1300, height: 950 } })).newPage();
  p.on('pageerror', e => errs.push(String(e)));
  const tabs = ['logic', 'cpu', 'mach', 'chal', 'contest', 'chip8', 'plc', 'robot', 'cluster', 'arcade', 'gfx', 'console', 'computer'];
  for (const lang of ['fa', 'en']) {
    await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.evaluate(l => { window.App.lang = l; window.App.save.lang = l; }, lang);
    for (const tab of tabs) {
      await p.evaluate(t => window.App.setTab(t), tab); await p.waitForTimeout(250);
      const r = await p.evaluate(() => {
        const txt = document.querySelector('main').innerText, empty = [];
        document.querySelectorAll('main .panel').forEach(e => { if (e.offsetHeight > 0 && !e.innerText.trim() && !e.querySelector('svg,canvas,input,select,textarea,img,button,table')) empty.push(e.outerHTML.slice(0, 90)); });
        return { backtick: /`/.test(txt), empty };
      });
      must(!r.backtick, lang + ' ' + tab + ': a literal backtick is visible');
      must(r.empty.length === 0, lang + ' ' + tab + ': an empty panel is drawn ' + r.empty.join(' | '));
    }
  }
  // the code chips are left-to-right and isolated
  await p.evaluate(() => { window.App.lang = 'fa'; window.App.setTab('mach'); }); await p.waitForTimeout(300);
  const chip = await p.evaluate(() => { const c = document.querySelector('code.ic'); if (!c) return null; const s = getComputedStyle(c); return { dir: s.direction, bidi: s.unicodeBidi, mono: /mono|Consolas|Menlo|monospace/i.test(s.fontFamily) }; });
  must(chip && chip.dir === 'ltr' && /isolate/.test(chip.bidi) && chip.mono, 'a code chip is monospace, ltr and isolated: ' + JSON.stringify(chip));
  // App.rich: an unclosed backtick stays literal
  must(await p.evaluate(() => { const d = document.createElement('div'); d.appendChild(window.App.rich('a `b` c `d')); return d.querySelectorAll('code').length === 1 && d.textContent === 'a b c `d'; }), 'rich(): one closed pair is a chip, an unclosed backtick stays text');
  // the CPU form: no select option is wider than its box
  await p.evaluate(() => window.App.setTab('cpu')); await p.waitForTimeout(300);
  const clipped = await p.evaluate(() => Array.from(document.querySelectorAll('.form select')).filter(s => { const o = s.options[s.selectedIndex]; const m = document.createElement('span'); m.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:' + getComputedStyle(s).font; m.textContent = o.text; document.body.appendChild(m); const w = m.offsetWidth; m.remove(); return w + 36 > s.clientWidth; }).map(s => s.options[s.selectedIndex].text));
  must(clipped.length === 0, 'CPU form select options are clipped: ' + clipped.join(' | '));
  console.log(errs.length ? errs.join('\n') : 'typography ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
