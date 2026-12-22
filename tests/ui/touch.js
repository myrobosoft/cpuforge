'use strict';
// Phone usability floor: no sideways page scroll anywhere, checkboxes and collapsible headings are big enough to tap,
// and the CPU block diagram stays readable (it scrolls sideways at a legible size instead of shrinking to 5 px text).
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium, devices } = require('playwright');
const TABS = ['roadmap', 'logic', 'cpu', 'mach', 'plc', 'robot', 'chal', 'contest', 'console', 'chip8', 'cluster', 'computer'];
(async () => {
  const b = await chromium.launch(), errs = [];
  const must = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  for (const [name, dev] of [['iphone13', devices['iPhone 13']], ['360x640', { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
    const ctx = await b.newContext(dev), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(String(e)));
    await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=roadmap');
    await p.evaluate(() => localStorage.setItem('cpuforge.v1', JSON.stringify({ lang: 'fa', unlockAll: true, tourSeen: { logic: 1, cpu: 1, plc: 1, robot: 1, mach: 1, chal: 1, contest: 1, console: 1, chip8: 1, cluster: 1, computer: 1 } })));
    for (const tab of TABS) {
      await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=' + tab); await p.waitForTimeout(500);
      const r = await p.evaluate(() => {
        const rows = [], sums = [];
        document.querySelectorAll('input[type=checkbox]').forEach(c => { if (c.offsetParent === null) return; const r = c.getBoundingClientRect(), l = c.closest('label, td'); rows.push([Math.round(r.width), l ? Math.round(l.getBoundingClientRect().height) : 0]); });
        document.querySelectorAll('summary').forEach(s => { if (s.offsetParent === null || s.closest('.tutorial.compact')) return; sums.push(Math.round(s.getBoundingClientRect().height)); });
        return { over: document.documentElement.scrollWidth - innerWidth, boxes: rows, sums };
      });
      must(r.over <= 1, name + ' ' + tab + ': no sideways page scroll (' + r.over + ' px over)');
      must(r.boxes.every(x => x[0] >= 20 && x[1] >= 36), name + ' ' + tab + ': checkboxes >= 20 px in a >= 36 px row ' + JSON.stringify(r.boxes.filter(x => !(x[0] >= 20 && x[1] >= 36)).slice(0, 3)));
      must(r.sums.every(h => h >= 36), name + ' ' + tab + ': collapsible headings >= 36 px ' + JSON.stringify(r.sums.filter(h => h < 36)));
    }
    await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=cpu'); await p.waitForTimeout(600);
    const d = await p.evaluate(() => { const s = document.querySelector('svg.dia'); if (!s) return null; const sc = s.getBoundingClientRect().width / s.viewBox.baseVal.width; const fs = [...s.querySelectorAll('text')].map(t => parseFloat(getComputedStyle(t).fontSize) * sc); return { min: Math.min(...fs), scrolls: s.parentElement.scrollWidth > s.parentElement.clientWidth, dir: getComputedStyle(s.parentElement).direction, left: s.parentElement.scrollLeft }; });
    must(d && d.min >= 8.5, name + ': CPU diagram text >= 8.5 px (is ' + (d && d.min.toFixed(1)) + ')');
    must(d && d.scrolls && d.dir === 'ltr' && d.left === 0, name + ': the diagram scrolls sideways and starts at its left edge');
    await ctx.close();
  }
  console.log(errs.length ? errs.join('\n') : 'touch ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
