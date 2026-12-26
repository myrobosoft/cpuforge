'use strict';
// UI-driven end-to-end test (needs Playwright + Chromium). Run: node tests/ui/cpu_missions.js  (after: node build.js)
const ROOT = require('path').resolve(__dirname, '..', '..');
const { chromium } = require('playwright');
const CPU = require(ROOT + '/src/cpu.js');
const Mi = require(ROOT + '/src/missions.js');
const Sol = require(ROOT + '/src/solutions.js');
const classic = CPU.PRESETS.classic8;
const CFGS = {
  nano: CPU.PRESETS.nano4,
  lean: Object.assign({}, classic, { name: 'Lean-8', memWords: 32, stack: 0, ops: CPU.ALL.filter((m) => !['MUL', 'CALL', 'RET', 'PUSH', 'POP'].includes(m)) }),
  tiny: { name: 'Tiny', bits: 8, regs: 4, immBits: 5, memWords: 8, stack: 0, micro: 'multi', ops: ['HLT', 'MOV', 'LDI', 'LD', 'LDX', 'STX', 'INC', 'DEC', 'CMP', 'JNC', 'JMP'] }
};
const SP = require('os').tmpdir();
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });
  page.on('dialog', (d) => d.accept());
  await page.goto('file://' + ROOT + '/dist/index.html?lang=fa');
  await page.waitForSelector('[data-menu-grid]');
  await page.evaluate(() => { App.save.unlockAll = true; App.save.tourSeen = { logic: true, cpu: true }; App.persist(); });
  let bad = 0;
  for (const m of Mi.CPU) {
    const cfg = CFGS[Sol.CPU_NEEDS[m.id]];
    await page.evaluate(([cfg, id, src]) => { App.save.cfg = cfg; App.save.lastCpu = id; App.save.cpuSub = 'program'; App.save.src[id] = src; App.tab = 'cpu'; App.setTab('cpu'); }, [cfg, m.id, Sol.CPU[m.id]]);
    await page.waitForSelector('.edwrap');
    await page.waitForTimeout(400);
    const asmMsg = (await page.locator('.err-list .msg').first().innerText()).trim();
    // run the first test at MAX speed and time it
    await page.evaluate(() => { const r = document.querySelector('input[type=range]'); r.value = 7; r.dispatchEvent(new Event('input')); });
    const t0 = Date.now();
    await page.click('.ctrl button.primary');
    await page.waitForFunction(() => /متوقف|Halted|✗|⚠/.test(document.querySelector('.statline').innerText), null, { timeout: 15000 }).catch(() => {});
    const runMs = Date.now() - t0;
    const status = (await page.locator('.statline').innerText()).replace(/\s+/g, ' ');
    await page.click('[data-tour="check"] button'); await page.waitForTimeout(250);
    const pass = await page.locator('.tbl tr.pass').count(), fail = await page.locator('.tbl tr.fail').count();
    const stars = await page.locator('.badge.on:has-text("★")').count();
    const good = (await page.locator('.msg.good').count()) > 0;
    const ok = good && fail === 0 && stars === 3;
    console.log(m.id.padEnd(3), (ok ? 'OK ' : 'BAD'), 'tests', pass + '/' + (pass + fail), 'badges', stars + '/3', '| first run', runMs + 'ms', '|', status.slice(0, 60), ok ? '' : '| asm: ' + asmMsg);
    if (!ok) { bad++; await page.screenshot({ path: SP + '/badcpu-' + m.id + '.png' }); }
  }
  // C10/C8 visuals
  console.log('PROBLEM CPU MISSIONS:', bad, '| page errors:', errors.length ? errors.join('\n') : 'none');
  await browser.close();
})().catch((e) => { console.error('SCRIPT FAIL', e); process.exit(1); });
