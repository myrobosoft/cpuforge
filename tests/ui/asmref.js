'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..'); const { chromium } = require('playwright'); const errs = [];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
  p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa'); await p.waitForTimeout(400);
  async function openHelp() { await p.click('button:has-text("?"), [data-help], button[aria-label="Help"], button[aria-label="راهنما"]').catch(async () => { await p.evaluate(() => window.App.help.open()); }); }
  // context: machines tab (AVR by default) opens the AVR reference
  await p.evaluate(() => { window.App.save.unlockAll = true; window.App.setTab('mach'); }); await p.waitForTimeout(300);
  await p.evaluate(() => window.App.help.open()); await p.waitForTimeout(200);
  let on = await p.$eval('.mnav button.on', e => e.getAttribute('data-id')); if (on !== 'avr') errs.push('mach tab should open avr topic, got ' + on);
  const n = await p.$$eval('[data-sample^="avr:"]', e => e.length); if (n < 5) errs.push('avr samples ' + n);
  const rows = await p.$$eval('table.isa tr', e => e.length); if (rows < 40) errs.push('avr rows ' + rows);
  const ch = await p.$$eval('[data-cheat="avr"] .ch', e => e.length); if (ch < 8) errs.push('avr cheat sheet items ' + ch);
  // run a sample inline
  await p.click('[data-sample="avr:sum"] [data-run="sum"]'); await p.waitForTimeout(100);
  let t = await p.$eval('[data-sample="avr:sum"] .rout', e => e.textContent); if (!/55/.test(t) || !/43/.test(t)) errs.push('avr sum output: ' + t);
  // every topic opens with no error, every sample runs
  for (const id of ['arm', 'vm8', 'mini', 'avr']) {
    await p.click('.mnav button[data-id="' + id + '"]'); await p.waitForTimeout(80);
    const ids = await p.$$eval('[data-sample]', els => els.map(e => e.getAttribute('data-sample')));
    for (const s of ids) { const rid = s.split(':')[1]; await p.click('[data-sample="' + s + '"] [data-run]'); const o = await p.$eval('[data-sample="' + s + '"] .rout', e => e.textContent); if (!o || /Error|خطا/.test(o)) errs.push(s + ' -> ' + o); }
  }
  // VM8: a canvas with lit pixels
  await p.click('.mnav button[data-id="vm8"]'); await p.click('[data-sample="vm8:diag"] [data-run]'); await p.waitForTimeout(100);
  const lit = await p.$eval('[data-rcv="diag"]', c => { const d = c.getContext('2d').getImageData(0, 0, 80, 80).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] > 150) k++; return k; });
  if (lit < 100) errs.push('vm8 canvas has too few lit pixels: ' + lit);
  await p.click('.mnav button[data-id="model"]'); t = await p.$eval('.mbody', e => e.textContent); if (!/65[,٬]536|۶۵٬۵۳۶/.test(t)) errs.push('model topic text missing');
  // Mini shows its compiled assembly
  await p.click('.mnav button[data-id="mini"]'); await p.click('[data-sample="mini:gcd"] [data-run]');
  t = await p.$eval('[data-sample="mini:gcd"] .rout', e => e.textContent); if (!/6/.test(t) || !/Classic-8/.test(t)) errs.push('mini gcd: ' + t);
  // contexts: console -> vm8, console with Mini -> mini, robot arm -> arm
  await p.evaluate(() => window.App.help.close()); 
  for (const [tab, setup, want] of [['console', () => { window.App.save.con = window.App.save.con || {}; window.App.save.con.lang = 'asm'; }, 'vm8'], ['console', () => { window.App.save.con.lang = 'mini'; }, 'mini'], ['robot', () => { window.App.save.robot = window.App.save.robot || {}; window.App.save.robot.arch = 'arm'; }, 'arm']]) {
    await p.evaluate(s => { eval('(' + s + ')')(); }, setup.toString()); await p.evaluate(t => window.App.setTab(t), tab); await p.waitForTimeout(250);
    await p.evaluate(() => window.App.help.open()); await p.waitForTimeout(150);
    on = await p.$eval('.mnav button.on', e => e.getAttribute('data-id')); if (on !== want) errs.push(tab + ' should open ' + want + ', got ' + on);
    await p.evaluate(() => window.App.help.close());
  }
  // English text of the AVR reference (the language switch just sets App.lang), then Persian again, and no horizontal scroll on a phone
  await p.evaluate(() => { window.App.lang = 'en'; window.App.help.open('avr'); }); await p.waitForTimeout(150);
  const en = await p.$eval('.mbody', e => e.textContent); if (!/Cheat sheet/.test(en) || !/Arduino Uno/.test(en)) errs.push('avr topic is not in English');
  await p.evaluate(() => { window.App.lang = 'fa'; });
  await p.evaluate(() => window.App.help.open('arm')); await p.waitForTimeout(150);
  const fa = await p.$eval('.mbody', e => e.textContent); if (!/اسمبلی|ثبات/.test(fa)) errs.push('arm topic is not in Persian');
  await p.setViewportSize({ width: 390, height: 800 }); await p.waitForTimeout(150);
  const hs = await p.evaluate(() => { const m = document.querySelector('.modal'); return m.scrollWidth > m.clientWidth + 2; }); if (hs) errs.push('help modal scrolls horizontally on a phone');
  console.log(errs.length ? errs.join('\n') : 'asmref ui OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
