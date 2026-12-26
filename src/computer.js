/*
 * computer.js — R4.6: the full-computer builder. No DOM.
 * Parts around YOUR CPU design (memory, display, speaker, power supply, clock) are bought with a budget, and a scenario's
 * scorecard asks: does the game run at the required frame rate, within the power supply and the budget?
 * Performance is measured, not guessed: the game ROM runs through the interpreter on your CPU design (your own VM8 interpreter from the
 * Console tab, or the licensed reference firmware) and the memory accesses and cycles per frame are counted.
 */
(function (root, factory) {
  var api = factory(typeof require === 'function' && typeof module === 'object' ? { CPU: require('./cpu.js'), Vm8: require('./vm8.js') } : { CPU: root.CPU, Vm8: root.Vm8 });
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Computer = api;
})(typeof self !== 'undefined' ? self : this, function (deps) {
  'use strict';
  var CPU = deps.CPU, V = deps.Vm8, SCALE = 1000;               // the toy clock: a CPU rated at N MHz runs at N kHz in these scenarios
  function L2(en, fa) { return { en: en, fa: fa }; }
  var PARTS = {
    mem: [
      { id: 'onchip', name: L2('On-chip RAM (built from your gates)', 'RAM روی تراشه (ساخته‌شده از گیت‌های خودت)'), ws: 0, refresh: 0, mw: 0, price: null },
      { id: 'sram', name: L2('SRAM chip', 'تراشهٔ SRAM'), ws: 1, refresh: 0, mw: 6, price: 70 },
      { id: 'dram', name: L2('DRAM chip (cheap, slow, needs refresh)', 'تراشهٔ DRAM (ارزان، کند، نیازمند تازه‌سازی)'), ws: 3, refresh: 0.06, mw: 3, price: 30 }
    ],
    display: [
      { id: 'ledbb', name: L2('LED matrix 16×16, driven by the CPU', 'ماتریس LED ۱۶×۱۶، رانده‌شده با CPU'), price: 25, mw: 10, drive: 256, maxHz: 60 },
      { id: 'ledctl', name: L2('LED matrix 16×16 with a controller', 'ماتریس LED ۱۶×۱۶ با کنترلر'), price: 50, mw: 12, drive: 0, maxHz: 60 },
      { id: 'epaper', name: L2('e-paper 16×16 (slow, tiny power)', 'کاغذ الکترونیکی ۱۶×۱۶ (کند، توان ناچیز)'), price: 20, mw: 1, drive: 0, maxHz: 2 }
    ],
    speaker: [
      { id: 'none', name: L2('no speaker', 'بدون بلندگو'), price: 0, mw: 0 },
      { id: 'piezo', name: L2('piezo speaker', 'بلندگوی پیزو'), price: 8, mw: 15 }
    ],
    psu: [
      { id: 'coin', name: L2('coin cell (25 mW)', 'باتری سکه‌ای (۲۵ میلی‌وات)'), price: 4, cap: 25 },
      { id: 'aaa', name: L2('2 × AAA (100 mW)', '۲ باتری AAA (۱۰۰ میلی‌وات)'), price: 10, cap: 100 },
      { id: 'usb', name: L2('USB 5 V (500 mW)', 'USB ۵ ولت (۵۰۰ میلی‌وات)'), price: 18, cap: 500 }
    ],
    soft: [
      { id: 'own', name: L2('my own VM8 interpreter (My console)', 'مفسر VM8 خودم («کنسول من»)'), price: 0 },
      { id: 'licensed', name: L2('licensed reference firmware', 'میان‌افزار مرجع (مجوزی)'), price: 30 }
    ],
    clock: [25, 50, 75, 100]
  };
  function part(kind, id) { var l = PARTS[kind]; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return l[0]; }
  var DEFAULT = { mem: 'onchip', display: 'ledbb', speaker: 'none', psu: 'aaa', soft: 'own', clock: 100 };

  var SCENARIOS = [
    { id: 'B1', rom: 'bounce', fps: 60, budget: 290, gold: 250, powerLimit: null, needSound: false,
      title: L2('Pocket bouncer', 'توپ جیبی'), brief: L2('The bouncing-ball game at 60 frames per second. Any power supply, but keep the price under budget. Gold: build it for less.', 'بازی توپ فنری با ۶۰ فریم در ثانیه. هر منبع توانی مجاز است ولی قیمت باید زیر بودجه بماند. طلایی: ارزان‌تر بساز.') },
    { id: 'B2', rom: 'paddle', fps: 50, budget: 310, gold: 265, powerLimit: null, needSound: false,
      title: L2('Arcade cabinet', 'کابینت آرکید'), brief: L2('The paddle game at 50 fps. It is heavier than the bouncer: every wait state and every cycle your display driver spends counts.', 'بازی پدل با ۵۰ فریم در ثانیه. از توپ فنری سنگین‌تر است: هر حالت انتظار و هر چرخه‌ای که راه‌انداز نمایشگر می‌خورد حساب می‌شود.') },
    { id: 'B3', rom: 'counter', fps: 2, budget: 250, gold: 215, powerLimit: 25, needSound: false,
      title: L2('Battery badge', 'نشان باتری‌دار'), brief: L2('The binary counter, only 2 fps, on a coin cell: the whole computer may draw at most 25 mW. Power, not speed, is the problem here.', 'شمارندهٔ دودویی فقط با ۲ فریم در ثانیه و روی باتری سکه‌ای: کل کامپیوتر حداکثر ۲۵ میلی‌وات می‌کشد. این‌جا مسئله توان است نه سرعت.') },
    { id: 'B4', rom: 'jingle', fps: 30, budget: 275, gold: 235, powerLimit: 100, needSound: true,
      title: L2('Jingle box', 'جعبهٔ آهنگک'), brief: L2('The jingle ROM needs sound: a speaker is mandatory, and it draws power while it sounds. 30 fps, at most 100 mW. Your interpreter must support BEEP and TIME (My console bonus).', 'ROM آهنگک صدا می‌خواهد: بلندگو اجباری است و موقع نواختن توان می‌کشد. ۳۰ فریم در ثانیه و حداکثر ۱۰۰ میلی‌وات. مفسر تو باید BEEP و TIME را بفهمد (جایزهٔ «کنسول من»).') },
    { id: 'B5', rom: 'bounce', fps: 30, budget: 240, gold: 220, powerLimit: null, needSound: false,
      title: L2('Budget handheld', 'دستی ارزان'), brief: L2('The bouncer at only 30 fps, but the price limit is tight. Slow and cheap parts are fine now — if the frame rate still holds.', 'توپ فنری فقط با ۳۰ فریم در ثانیه، ولی سقف قیمت تنگ است. حالا قطعه‌های کند و ارزان هم می‌شوند — به شرطی که نرخ فریم بماند.') }
  ];
  function rom(id) { var all = V.ROMS.concat(V.EXTRA); for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i]; return null; }

  var cache = {};
  // run one ROM through an interpreter on cfg: correctness + cycles/frame + memory accesses/frame
  function measure(cfg, src, romId) {
    var key = JSON.stringify(cfg) + '|' + romId + '|' + src; if (cache[key]) return cache[key];
    var r = measure0(cfg, src, romId); if (Object.keys(cache).length > 400) cache = {}; cache[key] = r; return r;
  }
  function measure0(cfg, src, romId) {
    var c = CPU.normalize(cfg), isa = CPU.buildISA(c); if (isa.errors && isa.errors.length) return { ok: false, why: 'isa', errors: isa.errors };
    var asm = CPU.assemble(src, c, isa); if (!asm.ok) return { ok: false, why: 'asm', errors: asm.errors };
    var rm = rom(romId), keys = V.keyScript(rm, rm.frames), m = new CPU.Machine(c, asm, { mem: V.image(rm.rom), input: keys }), fr = 0, last = 0, acc = 0, n = 0;
    while (!m.halted && !m.error && m.cycles < 4000000 && fr < rm.frames) {
      var tr = m.step(); n++; if (tr && (tr.read >= 0 || tr.write >= 0)) acc++;
      if (m.out.length !== last) { last = m.out.length; if (last % 2 === 0 && ov(m.out[last - 2]) === 0xF1) fr++; }
    }
    function ov(o) { return o && typeof o === 'object' ? o.v : o; }
    if (m.error) return { ok: false, why: 'run', error: m.error };
    if (fr < rm.frames) return { ok: false, why: 'frames', frames: fr };
    var ref = V.runRef(rm.rom, V.keyScript(rm, rm.frames), rm.frames), out = m.out.map(ov), good = out.length >= ref.out.length;
    for (var i = 0; good && i < ref.out.length; i++) if (out[i] !== ref.out[i]) good = false;
    if (!good) return { ok: false, why: 'wrong' };
    return { ok: true, cpf: m.cycles / fr, accPerFrame: acc / fr, instrPerFrame: n / fr, frames: fr };
  }

  function evaluate(scn, cfg, sel, interpSrc) {
    sel = Object.assign({}, DEFAULT, sel || {}); var c = CPU.normalize(cfg), cost = CPU.cost(c), mem = part('mem', sel.mem), disp = part('display', sel.display), spk = part('speaker', sel.speaker), psu = part('psu', sel.psu), soft = part('soft', sel.soft);
    var clk = PARTS.clock.indexOf(+sel.clock) >= 0 ? +sel.clock : 100, ramG = cost.parts.ram, ext = mem.id !== 'onchip';
    var price = { cpu: Math.round((cost.gates - ramG) / 25), mem: mem.price == null ? Math.round(ramG / 25) : mem.price, display: disp.price, speaker: spk.price, psu: psu.price, soft: soft.price };
    price.total = price.cpu + price.mem + price.display + price.speaker + price.psu + price.soft;
    var src = soft.id === 'licensed' ? V.REF_INTERP : interpSrc, meas = measure(c, src || '', scn.rom);
    var cpuPow = ext ? cost.powerMw * (1 - ramG / cost.gates) : cost.powerMw, snd = scn.needSound ? spk.mw : 0;
    var pow = { cpu: cpuPow * 0.2 + cpuPow * 0.8 * clk / 100, mem: mem.mw, display: disp.mw, speaker: snd };
    pow.total = pow.cpu + pow.mem + pow.display + pow.speaker;
    var fps = null, eff = null;
    if (meas.ok) {
      eff = (meas.cpf + meas.accPerFrame * mem.ws + disp.drive) * (1 + mem.refresh);
      fps = Math.min(disp.maxHz, cost.mhz * 1e6 / SCALE * clk / 100 / eff);
    }
    var checks = [
      { id: 'soft', pass: !!meas.ok, why: meas.ok ? null : meas.why },
      { id: 'fps', pass: !!meas.ok && fps >= scn.fps, value: fps, limit: scn.fps },
      { id: 'psu', pass: pow.total <= psu.cap, value: pow.total, limit: psu.cap },
      { id: 'power', pass: scn.powerLimit == null || pow.total <= scn.powerLimit, value: pow.total, limit: scn.powerLimit },
      { id: 'sound', pass: !scn.needSound || spk.id === 'piezo' },
      { id: 'budget', pass: price.total <= scn.budget, value: price.total, limit: scn.budget }
    ];
    var ok = checks.every(function (q) { return q.pass; });
    return { ok: ok, checks: checks, price: price, power: pow, fps: fps, effCycles: eff, meas: meas, stars: [ok, ok && soft.id === 'own', ok && soft.id === 'own' && price.total <= scn.gold], sel: sel, mhz: cost.mhz };
  }

  // cheapest passing configuration (used for calibration and tests)
  function cheapest(scn, cfg, interpSrc, licensedAllowed) {
    var best = null;
    PARTS.mem.forEach(function (m) { PARTS.display.forEach(function (d) { PARTS.speaker.forEach(function (s) { PARTS.psu.forEach(function (p) { PARTS.clock.forEach(function (k) { ['own', 'licensed'].forEach(function (f) {
      if (f === 'licensed' && !licensedAllowed) return;
      var r = evaluate(scn, cfg, { mem: m.id, display: d.id, speaker: s.id, psu: p.id, clock: k, soft: f }, interpSrc);
      if (r.ok && (!best || r.price.total < best.price.total)) best = r;
    }); }); }); }); }); });
    return best;
  }
  return { PARTS: PARTS, DEFAULT: DEFAULT, SCENARIOS: SCENARIOS, SCALE: SCALE, measure: measure, evaluate: evaluate, cheapest: cheapest, part: part };
});
