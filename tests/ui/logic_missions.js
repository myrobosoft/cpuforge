'use strict';
// UI-driven end-to-end test (needs Playwright + Chromium). Run: node tests/ui/logic_missions.js  (after: node build.js)
const ROOT = require('path').resolve(__dirname, '..', '..');
const { chromium } = require('playwright');
const { REF, build } = require(ROOT + '/tests/ref_logic.js');
const Mi = require(ROOT + '/src/missions.js');
const SP = require('os').tmpdir();
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=logic');
  await page.waitForSelector('svg.cv');
  await page.click('.top-tools details.cfg > summary'); await page.click('.top-tools label input'); // open all missions
  const center = async (s) => { const b = await page.locator(s).first().boundingBox(); return b && { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  let bad = 0;
  for (const m of Mi.LOGIC) {
    const { c } = build(m.id, REF[m.id]);
    const gates = c.nodes.filter((n) => !n.locked);
    await page.evaluate((lib) => { App.save.blocks = lib; Logic.setLib(lib); }, require(ROOT + '/src/logic.js').getLib());
    await page.click(`.mitem:has-text("${m.id} ·")`);
    await page.click('button:text-is("پاک‌کردن")');           // fresh board
    for (const g of gates) {
      if (g.type === 'BLK') await page.click(`.blkchip[data-blk="${g.blk}"] button >> nth=0`);
      else if (g.type === 'LOW' || g.type === 'HIGH') await page.locator('.pal > button.ghost').nth(g.type === 'LOW' ? 1 : 0).click();
      else await page.click(`.pal > button:text-is("${g.type}")`);
    }
    const ids = await page.$$eval('[data-node]', (els) => els.map((e) => e.getAttribute('data-node')));
    const io = c.nodes.filter((n) => n.locked), roleToUi = {};
    io.forEach((n, i) => { roleToUi[n.id] = ids[i]; });
    gates.forEach((g, i) => { roleToUi[g.id] = ids[io.length + i]; });
    await page.locator('svg.cv').evaluate((e) => e.scrollIntoView({ block: 'center' }));
    let failed = [];
    for (const w of c.wires) {
      const from = roleToUi[w.from], to = roleToUi[w.to];
      const before = await page.locator('path.wire').count();
      const a = await center(`[data-out="${from}"][data-fp="${w.fp || 0}"]`), b = await center(`[data-in="${to}:${w.pin}"]`);
      if (!a || !b) { failed.push('missing port ' + from + '->' + to); continue; }
      const srcUnder = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? (e.getAttribute('data-out') || e.className.baseVal || e.className || e.tagName) + '@' + Math.round(x) + ',' + Math.round(y) : null; }, [a.x, a.y]);
      const under = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? (e.getAttribute('data-in') || e.getAttribute('data-out') || e.tagName) : null; }, [b.x, b.y]);
      await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 3 }); await page.mouse.move(b.x, b.y, { steps: 3 }); await page.mouse.up();
      const after = await page.locator('path.wire').count();
      if (after !== before + 1) failed.push(`${w.from}->${w.to}:${w.pin} (src under: ${srcUnder}; target under cursor: ${under}, wanted ${to}:${w.pin})`);
    }
    await page.click('button:has-text("بررسی")'); await page.waitForTimeout(100);
    const ok = (await page.locator('.msg.good').count()) > 0, fails = await page.locator('.tbl tr.fail').count();
    const lean = (await page.locator('.badge.on:has-text("★")').count());
    console.log(m.id.padEnd(3), 'gates', String(gates.length).padStart(2), 'wires', String(c.wires.length).padStart(2), '| UI solved:', ok, '| fail rows', fails, '| badges', lean, failed.length ? '| WIRE FAILS: ' + failed.join('; ') : '');
    if (!ok || failed.length) { bad++; await page.screenshot({ path: SP + '/bad-' + m.id + '.png' }); }
  }
  console.log('PROBLEM MISSIONS:', bad, '| page errors:', errors.length ? errors.join('\n') : 'none');
  await browser.close();
})().catch((e) => { console.error('SCRIPT FAIL', e); process.exit(1); });
