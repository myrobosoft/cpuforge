const { chromium } = require('playwright'); const path = require('path'); const os = require('os');
const ROOT = path.resolve(__dirname, '..', '..');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1400, height: 950 } }), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + ROOT + '/dist/index.html?lang=fa&tab=logic');
  await p.waitForSelector('svg.cv');
  await p.click('.top-tools details.cfg > summary'); await p.click('.top-tools label input');
  const must = async (c, msg) => { if (!c) { errs.push('FAIL ' + msg); } };
  // logic tab
  await p.locator('.mitem').nth(2).click(); await p.locator('.lesson').first().waitFor();
  await must(await p.locator('.lesson[open]').count() === 1, 'L1 open by default');
  await p.locator('.lesson .tog').first().click(); await p.locator('.lesson .tog').nth(1).click();
  await must(await p.locator('.lesson .led.on').count() === 1, 'AND explorer gives 1 for 11');
  await must(await p.evaluate(() => { const e = document.querySelector('.lesson .led'); return e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().width > 40; }), 'the lesson lamp is a pill that holds its label (no text spilling out of a 22 px dot)');
  await p.locator('.lesson .qopt').nth(1).click(); await must(await p.locator('.qopt.bad').count() === 1, 'wrong answer marked');
  await p.locator('.lesson .qopt').nth(0).click(); await must(await p.locator('.qfb.good').count() === 1, 'right answer');
  await p.screenshot({ path: os.tmpdir() + '/les_L1.png' });
  // every logic mission renders a lesson with demo
  const n = await p.locator('.mitem').count();
  for (let i = 1; i < n; i++) {
    await p.locator('.mitem').nth(i).click();
    await must(await p.locator('.lesson .demo').count() === 1, 'demo on logic mission #' + i);
    if (await p.locator('.lesson .demo button.primary').count()) { await p.locator('.lesson .demo button.primary').click(); await must(await p.locator('.lesson .tt tr.cur').count() === 1, 'stepper row'); }
  }
  // cpu tab
  await p.evaluate(() => { App.save.cpuSub = 'program'; App.setTab('cpu'); });
  const cn = await p.locator('.mitem').count(); const expectCn = await p.evaluate(() => window.Missions.CPU.length + 1); await must(cn === expectCn, 'cpu missions listed: ' + cn + ' (expected ' + expectCn + ')');
  for (let i = 1; i < cn; i++) {
    await p.locator('.mitem').nth(i).click();
    await must(await p.locator('.lesson .trace tr').count() > 2, 'trace on C' + (i + 1));
  }
  // deep dive: present on every mission, opens, has a working extra quiz
  for (let i = 1; i < cn; i++) {
    await p.locator('.mitem').nth(i).click();
    await must(await p.locator('details.deep').count() === 1, 'deep dive on C' + i);
  }
  await p.locator('details.deep > summary').click();
  await must(await p.locator('details.deep .worked li').count() >= 4, 'worked steps visible');
  await must(await p.locator('details.deep .quiz').count() >= 2, 'extra quizzes');
  await p.locator('details.deep .quiz .qopt').first().click();
  await must(await p.locator('details.deep .qfb').first().textContent() !== '', 'quiz feedback');
  await p.screenshot({ path: os.tmpdir() + '/les_C10.png' });
  // language switch
  console.log(errs.length ? errs.join('\n') : 'LESSON UI OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
