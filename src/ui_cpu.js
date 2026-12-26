/* ui_cpu.js — CPU Lab: design your CPU, then program and debug it. */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, CPU = window.CPU, Missions = window.Missions, esc = App.esc;
  var CL = null;
  App.missionOf.cpu = function () { return CL && CL.mid; };

  var GROUPS = [
    ['ctl', 'Control', 'کنترل'], ['move', 'Move / load constant', 'جابه‌جایی و ثابت'], ['mem', 'Memory', 'حافظه'],
    ['alu', 'Arithmetic & compare', 'حساب و مقایسه'], ['logic', 'Logic', 'منطق بیتی'], ['shift', 'Shift', 'شیفت'],
    ['mul', 'Multiply (expensive)', 'ضرب (گران)'], ['jump', 'Jumps', 'پرش‌ها'], ['stack', 'Stack & calls', 'پشته و فراخوانی'], ['io', 'Input / output', 'ورودی/خروجی']
  ];
  var RAM_SIZES = [4, 8, 16, 32, 64, 128, 256, 512, 1024, 4096, 65536];
  var SPEEDS = [1, 2, 5, 10, 30, 100, 500, 0]; // 0 = max
  var SAMPLE = '; Sample: read N, print 1..N\n  IN R0\n  LDI R1, 0\nloop:\n  INC R1\n  OUT R1\n  CMP R1, R0\n  JNZ loop\n  HLT\n';

  function curMission() { return CL.mid ? Missions.CPU.filter(function (m) { return m.id === CL.mid; })[0] : null; }
  function srcKey() { return CL.mid || 'sandbox'; }
  function stars(id) { var p = App.save.cpu[id]; return p ? p.stars : 0; }
  function unlocked(i) { return Missions.isUnlocked(Missions.CPU, i, stars, App.save.unlockAll); }
  function parseList(s) {
    return App.normDigits(s || '').split(/[\s,]+/).filter(Boolean).map(function (x) { var v = /^0x/i.test(x) ? parseInt(x, 16) : parseInt(x, 10); return isNaN(v) ? 0 : v; });
  }
  function pad(s, n) { s = String(s); while (s.length < n) s = '0' + s; return s; }
  function saveCfg() { App.save.cfg = JSON.parse(JSON.stringify(CL.cfg)); App.persist(); }

  // ----------------------------------------------------------------------- diagram
  function diagramSvg(active) {
    var cfg = CL.cfg, isa = CL.isa, a = active || {};
    var B = [
      ['rom', 20, 14, 130, 56, 'ROM', (isa.progWords + ' × ' + isa.width + 'b')],
      ['pc', 178, 14, 90, 56, 'PC', (isa.immBits + ' bit')],
      ['ir', 298, 14, 110, 56, 'IR', (isa.width + ' bit')],
      ['cu', 438, 14, 110, 56, 'Control', (cfg.micro === 'multi' ? 'multi-cycle' : 'single-cycle')],
      ['regs', 20, 120, 150, 66, 'Registers', (cfg.regs + ' × ' + cfg.bits + 'b')],
      ['alu', 218, 120, 130, 66, 'ALU', 'bits ' + cfg.bits],
      ['flags', 398, 120, 150, 66, 'Flags', 'Z  C  N'],
      ['ram', 20, 224, 150, 56, 'RAM', (cfg.memWords + ' × ' + cfg.bits + 'b')],
      ['stack', 218, 224, 130, 56, 'Stack', cfg.stack ? (cfg.stack + ' deep') : 'none'],
      ['io', 398, 224, 150, 56, 'I/O', 'IN / OUT']
    ];
    function bus(d, key) { return '<path class="bus' + (a[key] ? ' act' : '') + '" d="' + d + '"/>'; }
    var s = '<svg class="dia" viewBox="0 0 568 296">';
    s += bus('M150 42 H178', 'rom') + bus('M268 42 H298', 'ir') + bus('M408 42 H438', 'cu');
    s += bus('M493 70 V100 M95 100 H493 M95 100 V120 M283 100 V120 M473 100 V120', 'cu');
    s += bus('M170 153 H218', 'regs') + bus('M348 153 H398', 'flags');
    s += bus('M95 186 V224 M283 186 V206 M95 206 H473 M283 206 V224 M473 206 V224', 'ram');
    B.forEach(function (b) {
      var dim = (b[0] === 'stack' && !cfg.stack) ? ' style="opacity:.35"' : '';
      s += '<g' + dim + '><rect class="blk' + (a[b[0]] ? ' act' : '') + '" x="' + b[1] + '" y="' + b[2] + '" width="' + b[3] + '" height="' + b[4] + '" rx="8"/>' +
        '<text x="' + (b[1] + b[3] / 2) + '" y="' + (b[2] + b[4] / 2 - 2) + '">' + b[5] + '</text>' +
        '<text class="sm" x="' + (b[1] + b[3] / 2) + '" y="' + (b[2] + b[4] / 2 + 12) + '">' + esc(b[6]) + '</text></g>';
    });
    return s + '</svg>';
  }
  function activeFromTrace(tr) {
    var a = { rom: 1, pc: 1, ir: 1, cu: 1 };
    if (!tr) return a;
    if (tr.wreg >= 0 || tr.alu || tr.grp === 'move') a.regs = 1;
    if (tr.alu) { a.alu = 1; a.flags = 1; }
    if (tr.read >= 0 || tr.write >= 0) a.ram = 1;
    if (tr.grp === 'stack') a.stack = 1;
    if (tr.io) a.io = 1;
    return a;
  }

  // ----------------------------------------------------------------------- design view
  function recompute() {
    CL.isa = CPU.buildISA(CL.cfg);
    try { CL.cost = CPU.cost(CL.cfg, CL.isa); } catch (e) { CL.cost = { parts: {}, gates: 0, periodNs: 1, mhz: 0, powerMw: 0 }; }
  }

  function onCfg() {
    recompute(); saveCfg(); CL.dirtyAsm = true;
    updateDesign();
  }

  function groupLabel(g) { var r = GROUPS.filter(function (x) { return x[0] === g; })[0]; return App.lang === 'fa' ? r[2] : r[1]; }

  function renderDesign(body) {
    var cfg = CL.cfg;
    var presetSel = h('select', { onchange: function (e) {
      var k = e.target.value; if (!k) return;
      CL.cfg = CPU.normalize(JSON.parse(JSON.stringify(CPU.PRESETS[k]))); e.target.value = ''; saveCfg(); recompute(); CL.dirtyAsm = true; renderSub();
    } }, h('option', { value: '', text: '— ' + t('preset') + ' —' }),
      Object.keys(CPU.PRESETS).map(function (k) { var p = CPU.PRESETS[k]; return h('option', { value: k, text: p.name + ' (' + p.bits + '-bit, ' + p.ops.length + ' ops)' }); }));

    function sel(label, key, vals, num) {
      var cur = cfg[key];
      if (vals.indexOf(cur) < 0) vals = vals.concat([cur]).sort(function (x, y) { return x - y; });
      return h('label', null, label, h('select', { onchange: function (e) { cfg[key] = +e.target.value; onCfg(); } },
        vals.map(function (v) { return h('option', { value: v, text: String(v), selected: v === cur }); })));
    }
    var form = h('div', { class: 'form' },
      h('label', null, t('preset'), presetSel),
      h('label', null, t('f_name'), h('input', { type: 'text', value: cfg.name, maxlength: 24, oninput: function (e) { cfg.name = e.target.value; saveCfg(); CL.metaDirty = true; } })),
      sel(t('f_bits'), 'bits', [4, 8, 16]), sel(t('f_regs'), 'regs', [2, 4, 8, 16]),
      h('label', null, t('f_imm'), h('input', { type: 'number', min: 4, max: 16, value: cfg.immBits, onchange: function (e) { cfg.immBits = Math.max(4, Math.min(16, +e.target.value || 8)); e.target.value = cfg.immBits; onCfg(); } })),
      sel(t('f_ram'), 'memWords', RAM_SIZES),
      h('label', null, t('f_stack'), h('input', { type: 'number', min: 0, max: 32, value: cfg.stack, onchange: function (e) { cfg.stack = Math.max(0, Math.min(32, +e.target.value || 0)); e.target.value = cfg.stack; onCfg(); } })),
      h('label', null, t('f_micro'), h('select', { onchange: function (e) { cfg.micro = e.target.value; onCfg(); } },
        h('option', { value: 'multi', title: t('m_multi_tip'), text: t('m_multi'), selected: cfg.micro === 'multi' }), h('option', { value: 'single', text: t('m_single'), selected: cfg.micro === 'single' }))),
      (App.aluInfo && App.aluInfo()) ? h('label', null, t('f_alu'), h('select', { 'data-cpu-alu': '', onchange: function (e) { cfg.alu = e.target.value; onCfg(); } },
        h('option', { value: 'builtin', text: t('alu_builtin'), selected: cfg.alu !== 'custom' }), h('option', { value: 'custom', text: t('alu_custom'), selected: cfg.alu === 'custom' }))) : null);

    // instruction table
    CL.rows = {};
    var tbl = h('table', { class: 'isa' });
    tbl.appendChild(h('tr', null, h('th', { text: t('col_on') }), h('th', { text: t('col_mn') }), h('th', { text: t('col_args') }), h('th', { text: t('col_desc') }), h('th', { text: t('col_op') })));
    GROUPS.forEach(function (g) {
      tbl.appendChild(h('tr', { class: 'grp' }, h('td', { colspan: 5, text: groupLabel(g[0]) })));
      CPU.OPS.filter(function (o) { return o.grp === g[0]; }).forEach(function (o) {
        var cb = h('input', { type: 'checkbox', 'aria-label': o.m + ' — ' + t('col_on'), checked: cfg.ops.indexOf(o.m) >= 0, onchange: function (e) {
          var i = cfg.ops.indexOf(o.m);
          if (e.target.checked && i < 0) cfg.ops.push(o.m);
          if (!e.target.checked && i >= 0) cfg.ops.splice(i, 1);
          onCfg();
        } });
        var op = h('input', { type: 'number', 'aria-label': o.m + ' — ' + t('col_op'), min: 0, value: cfg.opcodes[o.m] === undefined ? '' : cfg.opcodes[o.m], onchange: function (e) {
          if (e.target.value === '') delete cfg.opcodes[o.m]; else cfg.opcodes[o.m] = Math.max(0, Math.floor(+e.target.value));
          onCfg();
        } });
        var tr = h('tr', null, h('td', null, cb), h('td', { class: 'mono', text: o.m }), h('td', { class: 'mono dim', text: o.fmt }),
          h('td', { text: o[App.lang] || o.en }), h('td', null, op));
        CL.rows[o.m] = { tr: tr, op: op };
        tbl.appendChild(tr);
      });
    });
    function setOps(list) { cfg.ops = list.slice(); renderSub(); onCfg(); }
    var left = h('div', null,
      h('div', { class: 'panel' }, form),
      h('div', { class: 'panel' }, h('div', { class: 'row' }, h('h3', { class: 'grow', text: t('isa_title') }),
        h('button', { text: t('isa_all'), onclick: function () { setOps(CPU.ALL); } }),
        h('button', { text: t('isa_basic'), onclick: function () { setOps(CPU.PRESETS.nano4.ops); } }),
        h('button', { text: t('isa_none'), onclick: function () { setOps([]); } })), tbl));
    CL.dStats = h('div'); CL.dMsgs = h('div'); CL.dWord = h('div'); CL.dCost = h('div'); CL.dDia = h('div', { class: 'dia-scroll' });
    var right = h('div', null,
      h('div', { class: 'panel', 'data-tour': 'cost' }, h('div', { class: 'row' }, h('h3', { class: 'grow', text: t('cost') }), h('button', { class: 'ghost', 'data-ds': '1', text: '📄 ' + t('datasheet'), onclick: function () { var htm = window.Datasheet.html(CL.cfg, App.lang), blob = new Blob([htm], { type: 'text/html' }), a = h('a', { href: URL.createObjectURL(blob), download: (CL.cfg.name || 'cpu').replace(/[^\w\-\u0600-\u06FF ]+/g, '').trim().replace(/ +/g, '-') + '-datasheet.html' }); document.body.appendChild(a); a.click(); a.remove(); } }), h('button', { class: 'ghost', text: '❓ ' + t('help'), onclick: function () { App.help.open('design'); } })), CL.dStats, CL.dMsgs, h('h4', { text: t('word_fmt') }), CL.dWord, CL.dCost),
      h('div', { class: 'panel' }, h('h3', { text: t('diagram') }), CL.dDia, h('p', { class: 'dim', style: 'font-size:.82rem', text: t('rm_fde') })));
    body.appendChild(h('div', { class: 'dgrid' }, left, right));
    updateDesign();
  }

  function updateDesign() {
    if (!CL.dStats) return;
    var isa = CL.isa, c = CL.cost, cfg = CL.cfg, m = curMission();
    CL.dStats.innerHTML = '<div class="stats">' +
      '<div><div class="big">' + c.gates + '</div><small>' + t('total_gates') + '</small></div>' +
      '<div><div class="big">' + App.fmt(c.mhz, 0) + ' MHz</div><small>' + t('clock') + '</small></div>' +
      '<div><div class="big">' + App.fmt(c.powerMw, 1) + ' mW</div><small>' + t('power') + '</small></div>' +
      '<div><div class="big">' + isa.width + '</div><small>' + t('bits') + ' / ' + t('f_opcode') + '+rd+rs+imm</small></div>' +
      '<div><div class="big">' + isa.progWords + '</div><small>' + t('rom_words') + ' (' + t('words') + ')</small></div></div>';
    var msgs = CL.dMsgs; msgs.innerHTML = '';
    isa.errors.forEach(function (e) { msgs.appendChild(h('div', { class: 'msg bad', text: '✗ ' + App.msg(e) })); });
    isa.warnings.forEach(function (e) { msgs.appendChild(h('div', { class: 'msg warn', text: '⚠ ' + App.msg(e) })); });
    if (!isa.errors.length) msgs.appendChild(h('div', { class: 'msg good', text: '✓ ' + t('design_ok') }));
    if (m) msgs.appendChild(reqBox(m));
    var tot = isa.opBits + 2 * isa.regBits + isa.immBits;
    CL.dWord.innerHTML = '<div class="wordfmt">' +
      [['f-op', isa.opBits, t('f_opcode')], ['f-rd', isa.regBits, 'rd'], ['f-rs', isa.regBits, 'rs'], ['f-imm', isa.immBits, 'imm']].map(function (f) {
        return '<div class="' + f[0] + '" style="flex:' + f[1] + '">' + f[2] + ' ' + f[1] + '</div>';
      }).join('') + '</div>';
    var parts = c.parts, max = 1, k;
    for (k in parts) if (parts[k] > max) max = parts[k];
    var names = { regs: 'part_regs', alu: 'part_alu', flags: 'part_flags', pc: 'part_pc', ir: 'part_ir', ctrl: 'part_ctrl', ram: 'part_ram', rom: 'part_rom', stack: 'part_stack', io: 'part_io' };
    CL.dCost.innerHTML = Object.keys(names).filter(function (p) { return parts[p] > 0; }).map(function (p) {
      return '<div class="costrow"><span>' + esc(t(names[p])) + '</span><div class="meter"><i style="width:' + (parts[p] / max * 100) + '%"></i></div><span class="mono">' + Math.round(parts[p]) + '</span></div>';
    }).join('');
    CL.dDia.innerHTML = diagramSvg(null);
    // placeholders show the auto-assigned opcodes; disabled instructions are dimmed
    for (k in CL.rows) {
      var on = cfg.ops.indexOf(k) >= 0, r = CL.rows[k];
      r.tr.className = on ? '' : 'off';
      r.op.disabled = !on;
      r.op.placeholder = on && isa.byMn[k] !== undefined ? String(isa.byMn[k]) : '';
    }
  }

  function reqBox(m) {
    var c = CL.cost, cfg = CL.cfg, L = m.limits, items = [];
    items.push([cfg.bits >= m.minBits, t('need_bits', m.minBits)]);
    if (L.maxMem) items.push([cfg.memWords <= L.maxMem, t('need_mem', L.maxMem) + ' (' + cfg.memWords + ')']);
    if (L.maxGates) items.push([c.gates <= L.maxGates, t('need_gates', L.maxGates) + ' (' + c.gates + ')']);
    return h('div', { class: 'msg ' + (items.every(function (i) { return i[0]; }) ? 'good' : 'warn') }, t('mission_needs') + ': ',
      items.map(function (i) { return h('span', { class: 'badge' + (i[0] ? ' on' : ''), text: (i[0] ? '✓ ' : '✗ ') + i[1] }); }));
  }

  // ----------------------------------------------------------------------- program view
  function initFor() {
    var m = curMission();
    if (m) { var tc = m.tests[CL.testIdx] || m.tests[0]; return { mem: tc.mem, input: tc.input }; }
    return { mem: parseList(CL.ramText), input: parseList(CL.inText) };
  }

  function reassemble(keepRun) {
    stopRun();
    recompute();
    CL.errors = []; CL.asm = null; CL.machine = null; CL.status = null;
    if (!CL.isa.ok) CL.designBad = true;
    else {
      CL.designBad = false;
      CL.asm = CPU.assemble(CL.src, CL.cfg, CL.isa);
      if (CL.asm.ok) CL.machine = new CPU.Machine(CL.cfg, CL.asm, initFor());
      else CL.errors = CL.asm.errors;
    }
    CL.dirtyAsm = false;
    CL.prevRegs = CL.machine ? CL.machine.regs.slice() : [];
    drawEditor(); drawErrors(); drawState();
  }

  function hlLine(line) {
    var code = line, cm = '', ci = line.search(/;|\/\//);
    if (ci >= 0) { code = line.slice(0, ci); cm = line.slice(ci); }
    var re = /([A-Za-z_.$][\w.$]*)(\s*:)|(\.[A-Za-z]+)|\b([Rr]\d+)\b|(0x[0-9a-fA-F]+|0b[01]+|\d+|'.')|([A-Za-z_][\w]*)|([\s\S])/g, out = '', m, first = true;
    while ((m = re.exec(code))) {
      if (m[1]) out += '<span class="t-l">' + esc(m[1]) + '</span>' + esc(m[2]);
      else if (m[3]) out += '<span class="t-d">' + esc(m[3]) + '</span>';
      else if (m[4]) out += '<span class="t-r">' + esc(m[4]) + '</span>';
      else if (m[5]) out += '<span class="t-n">' + esc(m[5]) + '</span>';
      else if (m[6]) {
        var up = m[6].toUpperCase();
        if (first && CPU.BY_MN[up]) out += '<span class="' + (CL.isa.byMn[up] !== undefined ? 't-m' : 't-x') + '">' + esc(m[6]) + '</span>';
        else out += esc(m[6]);
        first = false;
      } else out += esc(m[7]);
    }
    return out + (cm ? '<span class="t-c">' + esc(cm) + '</span>' : '');
  }

  function lineToAddr(line) {
    if (!CL.asm || !CL.asm.program) return -1;
    for (var i = 0; i < CL.asm.program.length; i++) if (CL.asm.program[i].line === line) return CL.asm.program[i].addr;
    return -1;
  }

  function drawEditor() {
    if (!CL.el || !CL.el.pre) return;
    var lines = CL.src.split('\n'), errLines = {}, bpLines = {}, curLine = -1, i;
    CL.errors.forEach(function (e) { if (e.line) errLines[e.line] = true; });
    if (CL.asm && CL.asm.program) CL.asm.program.forEach(function (p) { if (CL.bp[p.addr]) bpLines[p.line] = true; });
    if (CL.machine && CL.asm && CL.asm.program[CL.machine.pc]) curLine = CL.asm.program[CL.machine.pc].line;
    var html = '', gut = '';
    for (i = 0; i < lines.length; i++) {
      var n = i + 1;
      html += '<div class="l' + (errLines[n] ? ' err' : '') + (n === curLine ? ' cur' : '') + (bpLines[n] ? ' bpl' : '') + '">' + (hlLine(lines[i]) || ' ') + '</div>';
      gut += '<div data-line="' + n + '" class="' + (bpLines[n] ? 'bp' : '') + '">' + n + '</div>';
    }
    CL.el.pre.innerHTML = html; CL.el.gut.innerHTML = gut;
    CL.el.pre.scrollTop = CL.el.ta.scrollTop; CL.el.pre.scrollLeft = CL.el.ta.scrollLeft; CL.el.gut.scrollTop = CL.el.ta.scrollTop;
  }

  function drawErrors() {
    var box = CL.el.errs; box.innerHTML = '';
    if (CL.designBad) {
      box.appendChild(h('div', { class: 'msg bad' }, '✗ ' + t('fix_design') + ' ', h('button', { text: t('sub_design'), onclick: function () { setSub('design'); } })));
      CL.isa.errors.slice(0, 4).forEach(function (e) { box.appendChild(h('div', { class: 'msg bad', text: App.msg(e) })); });
      return;
    }
    if (CL.errors.length) {
      CL.errors.slice(0, 8).forEach(function (e) { box.appendChild(h('div', { class: 'msg bad' }, h('b', { class: 'mono', text: (e.line ? 'L' + e.line + ': ' : '') }), App.msg(e))); });
      if (CL.errors.length > 8) box.appendChild(h('div', { class: 'dim', text: '… +' + (CL.errors.length - 8) }));
    } else if (CL.asm) {
      box.appendChild(h('div', { class: 'msg good', text: '✓ ' + t('asm_ok') + ': ' + CL.asm.program.length + ' ' + t('asm_words') }));
    }
  }

  function bitsOf(v, n) { return pad(v.toString(2), n); }

  function drawState() {
    var E = CL.el; if (!E || !E.regs) return;
    var m = CL.machine, cfg = CL.cfg, isa = CL.isa;
    if (!m) {
      E.stat.textContent = ''; E.regs.innerHTML = ''; E.flags.innerHTML = ''; E.leds.innerHTML = ''; E.outs.textContent = '';
      E.ram.innerHTML = ''; E.stackBox.textContent = ''; E.list.innerHTML = ''; E.dia.innerHTML = CL.isa.ok ? diagramSvg(null) : '';
      E.ramNav.innerHTML = ''; setButtons(); return;
    }
    var status = CL.status || (m.halted ? 'halt' : null);
    var stTxt = '';
    if (m.error) stTxt = '✗ ' + App.msg(m.error);
    else if (status === 'halt') stTxt = '■ ' + t('halted');
    else if (status === 'limit') stTxt = '⚠ ' + t('hit_limit');
    else if (status === 'bp') stTxt = '● ' + t('hit_bp');
    else if (CL.running) stTxt = '▶ ' + t('running');
    E.stat.innerHTML = '<b>PC</b> ' + m.pc + ' &nbsp; <b>' + esc(t('cycles')) + '</b> ' + m.cycles + ' &nbsp; <b>' + esc(t('instrs')) + '</b> ' + m.instrs +
      (m.last ? ' &nbsp; <span class="dim">' + esc(CPU.disasm(m.last.word, isa)) + '</span>' : '') +
      (stTxt ? '<div class="' + (m.error ? 'bad-t' : status === 'halt' ? 'good-t' : 'warn-t') + '">' + esc(stTxt) + '</div>' : '');
    var hexw = Math.ceil(cfg.bits / 4);
    E.regs.innerHTML = m.regs.map(function (v, i) {
      return '<div class="reg' + (CL.prevRegs[i] !== v ? ' ch' : '') + '"><b>R' + i + '</b> ' + v + ' <span class="dim">0x' + pad(v.toString(16).toUpperCase(), hexw) + '</span></div>';
    }).join('');
    E.flags.innerHTML = ['Z', 'C', 'N'].map(function (f) { return '<div class="flag' + (m[f.toLowerCase()] ? ' on' : '') + '">' + f + '</div>'; }).join('');
    CL.prevRegs = m.regs.slice();
    // outputs
    var last = m.out.length ? m.out[m.out.length - 1].v : 0;
    if (CL.mid === 'C8') {
      E.leds.innerHTML = ['r', 'y', 'g'].map(function (c, i) { return '<div class="led ' + c + ((last >> (2 - i)) & 1 ? ' on' : '') + '" style="width:30px;height:30px"></div>'; }).join('');
    } else {
      var nb = Math.min(cfg.bits, 16), s = '';
      for (var b = nb - 1; b >= 0; b--) s += '<div class="led' + ((last >> b) & 1 ? ' on' : '') + '"></div>';
      E.leds.innerHTML = s;
    }
    E.outs.textContent = m.out.length ? m.out.map(function (o) { return o.v; }).join(', ') : '—';
    E.stackBox.textContent = cfg.stack ? '[' + m.stack.join(', ') + ']  (' + m.stack.length + '/' + cfg.stack + ')' : '—';
    // RAM
    var per = 128, pages = Math.ceil(m.mem.length / per);
    if (CL.ramPage >= pages) CL.ramPage = 0;
    var base = CL.ramPage * per, ram = '', lw = m.last ? m.last.write : -1, lr = m.last ? m.last.read : -1;
    for (var a = base; a < Math.min(base + per, m.mem.length); a++) {
      ram += '<span class="' + (a === lw ? 'w' : a === lr ? 'r' : m.mem[a] ? 'nz' : '') + '" title="[' + a + '] = ' + m.mem[a] + '">' + pad(m.mem[a].toString(16), hexw) + '</span>';
    }
    E.ram.innerHTML = ram;
    E.ramNav.innerHTML = '';
    if (pages > 1) {
      E.ramNav.appendChild(h('button', { text: '◀', onclick: function () { CL.ramPage = (CL.ramPage + pages - 1) % pages; drawState(); } }));
      E.ramNav.appendChild(h('span', { class: 'dim mono', text: ' ' + base + '–' + (Math.min(base + per, m.mem.length) - 1) + ' ' }));
      E.ramNav.appendChild(h('button', { text: '▶', onclick: function () { CL.ramPage = (CL.ramPage + 1) % pages; drawState(); } }));
    }
    // listing
    var html = '';
    CL.asm.program.forEach(function (p) {
      html += '<div class="ln' + (p.addr === m.pc ? ' cur' : '') + (CL.bp[p.addr] ? ' bp' : '') + '" data-addr="' + p.addr + '"><span class="dim">' + p.addr + '</span><span>' + esc(CPU.disasm(p.word, isa)) +
        '</span><span class="bits"><span class="f-op">' + bitsOf(p.op, isa.opBits) + '</span><span class="f-rd">' + bitsOf(p.rd, isa.regBits) + '</span><span class="f-rs">' + bitsOf(p.rs, isa.regBits) + '</span><span class="f-imm">' + bitsOf(p.imm, isa.immBits) + '</span></span></div>';
    });
    E.list.innerHTML = html;
    var curEl = E.list.querySelector('.cur'); if (curEl) { var r = curEl.offsetTop - E.list.offsetTop; if (r < E.list.scrollTop || r > E.list.scrollTop + E.list.clientHeight - 24) E.list.scrollTop = Math.max(0, r - 60); }
    E.dia.innerHTML = diagramSvg(activeFromTrace(m.last));
    drawEditor(); setButtons();
  }

  function setButtons() {
    var E = CL.el, m = CL.machine, ok = !!m, over = m && (m.halted || m.error);
    E.bRun.disabled = !ok || over || CL.running; E.bPause.disabled = !CL.running; E.bStep.disabled = !ok || over || CL.running; E.bReset.disabled = !ok;
  }

  // ----------------------------------------------------------------------- running
  function limit() { var mi = curMission(); return mi ? mi.limits.maxCycles : 2000000; }
  function stopRun() { CL.running = false; if (CL.raf) cancelAnimationFrame(CL.raf); CL.raf = 0; }
  function startRun() {
    var m = CL.machine; if (!m || m.halted || m.error) return;
    CL.running = true; CL.status = null; CL.skipBp = true; CL.acc = 0; CL.last = performance.now();
    CL.raf = requestAnimationFrame(tick); drawState();
  }
  function tick(now) {
    if (!CL || !CL.running) return;
    var m = CL.machine, dt = Math.min(100, now - CL.last), rate = SPEEDS[CL.speed], n, t0 = performance.now();
    CL.last = now;
    if (rate === 0) n = 1e9; else { CL.acc += dt / 1000 * rate; n = Math.floor(CL.acc); CL.acc -= n; if (n > 5000) n = 5000; }
    while (n-- > 0) {
      if (m.halted || m.error) break;
      if (m.cycles >= limit()) { CL.status = 'limit'; break; }
      if (CL.bp[m.pc] && !CL.skipBp) { CL.status = 'bp'; break; }
      CL.skipBp = false;
      m.step();
      if (rate === 0 && (m.instrs & 1023) === 0 && performance.now() - t0 > 12) break;
    }
    if (m.halted || m.error || CL.status) { stopRun(); drawState(); return; }
    drawState();
    CL.raf = requestAnimationFrame(tick);
  }
  function stepOnce() {
    var m = CL.machine; if (!m || m.halted || m.error) return;
    if (m.cycles >= limit()) { CL.status = 'limit'; drawState(); return; }
    CL.status = null; m.step(); drawState();
  }
  function resetMachine() {
    stopRun(); CL.status = null;
    if (CL.asm && CL.asm.ok) { CL.machine = new CPU.Machine(CL.cfg, CL.asm, initFor()); CL.prevRegs = CL.machine.regs.slice(); }
    drawState();
  }

  // ----------------------------------------------------------------------- mission check
  function check() {
    var m = curMission(); if (!m) return;
    var r = Missions.checkCpu(m, CL.cfg, CL.src), box = CL.el.res; box.innerHTML = '';
    box.appendChild(h('h3', { text: t('results') }));
    if (r.stage !== 'run') {
      r.errors.slice(0, 6).forEach(function (e) { box.appendChild(h('div', { class: 'msg bad' }, h('b', { class: 'mono', text: e.line ? 'L' + e.line + ': ' : '' }), App.msg(e))); });
      return;
    }
    var tb = h('table', { class: 'tbl' });
    tb.appendChild(h('tr', null, h('th', { text: '#' }), h('th', { text: 'input' }), h('th', { text: t('got') }), h('th', { text: t('expected') }), h('th', { text: t('cycles') }), h('th', { text: '' })));
    function short(a) { if (!a) return '—'; var s = a.slice(0, 10).join(','); return a.length > 10 ? s + ',…' : s; }
    r.tests.forEach(function (x, i) {
      var why = '';
      if (x.reason) {
        var k = x.reason.kind;
        why = k === 'error' ? App.msg(x.reason.err) : k === 'timeout' ? t('r_timeout', x.reason.max) : k === 'out' ? t('r_out') : k === 'mem' ? t('r_mem') : t('r_gap', x.reason.index + 1, x.reason.gap, x.reason.need);
      }
      var exp = x.expected ? short(x.expected) : (x.expectedMem ? 'RAM[' + x.memBase + '..]=' + short(x.expectedMem) : '—');
      var got = x.expected ? short(x.got) : (x.gotMem ? 'RAM[' + x.memBase + '..]=' + short(x.gotMem) : short(x.got));
      tb.appendChild(h('tr', { class: x.pass ? 'pass' : 'fail', title: why, onclick: function () { CL.testIdx = i; if (CL.el.tsel) CL.el.tsel.value = i; reassemble(); } },
        h('td', { text: String(i + 1) }), h('td', { class: 'm', text: short((x.mem && !x.expectedMem ? [] : []).concat(x.input || [])) }),
        h('td', { class: 'm', text: got }), h('td', { class: 'm', text: exp }), h('td', { class: 'm', text: String(x.cycles) }), h('td', { text: x.pass ? '✓' : '✗' })));
      if (!x.pass && why) tb.appendChild(h('tr', { class: 'fail' }, h('td', { colspan: 6, class: 'warn-t', text: why })));
    });
    box.appendChild(tb);
    var a = r.achievements, mt = r.metrics, n = (a.correct ? 1 : 0) + (a.fast ? 1 : 0) + (a.lean ? 1 : 0);
    if (a.correct) box.appendChild(h('div', { class: 'msg good', text: '✓ ' + t('solved') + ' ' + App.stars(n, 3) }));
    else box.appendChild(h('div', { class: 'msg bad', text: '✗ ' + t('not_yet') }));
    box.appendChild(h('div', { class: 'mono', style: 'font-size:.82rem;direction:ltr' },
      t('m_cycles') + ': ' + mt.cycles + ' / ' + m.par.cycles + '  ·  ' + t('m_size') + ': ' + mt.size + ' / ' + m.par.size + '  ·  ' + t('m_gates') + ': ' + mt.gates + ' / ' + m.par.gates + '  ·  ' + t('m_time') + ': ' + App.fmt(mt.timeUs, 2) + ' µs'));
    box.appendChild(h('div', null,
      h('span', { class: 'badge' + (a.correct ? ' on' : ''), text: (a.correct ? '★ ' : '☆ ') + t('ach_correct') }),
      h('span', { class: 'badge' + (a.fast ? ' on' : ''), text: (a.fast ? '★ ' : '☆ ') + t('ach_fast') }),
      h('span', { class: 'badge' + (a.lean ? ' on' : ''), text: (a.lean ? '★ ' : '☆ ') + t('ach_leanc') })));
    var prev = App.save.cpu[m.id] || { stars: 0 };
    if (n > prev.stars || (n === prev.stars && a.correct)) App.save.cpu[m.id] = { stars: Math.max(n, prev.stars), best: mt };
    App.persist();
    drawMissionList();
    if (a.correct) { App.toast(t('solved') + ' ' + App.stars(n, 3)); App.won(n, prev.stars); } else App.won(0, 0);
  }

  // ----------------------------------------------------------------------- layout
  function drawMissionList() {
    var box = CL.el.list0; box.innerHTML = '';
    box.appendChild(h('button', { class: 'mitem' + (!CL.mid ? ' on' : ''), onclick: function () { switchMission(null); } }, h('span', { text: '🧪 ' + t('sandbox') })));
    box.appendChild(h('h4', { text: t('era3') }));
    Missions.CPU.forEach(function (m, i) {
      var ok = unlocked(i);
      box.appendChild(h('button', { class: 'mitem' + (CL.mid === m.id ? ' on' : '') + (ok ? (stars(m.id) >= 3 ? ' s-done' : stars(m.id) >= 1 ? ' s-part' : '') : ' lock'), title: ok ? '' : t('locked'),
        onclick: function () { if (ok) switchMission(m.id); else App.toast(t('locked')); } },
      h('span', { text: (m.optional ? '✦ ' : '') + m.id + ' · ' + m.title[App.lang] }), h('span', { class: 'st', text: ok ? App.stars(stars(m.id), 3) : '🔒' })));
    });
  }

  function loadSrc() {
    var s = App.save.src[srcKey()];
    if (typeof s !== 'string') {
      var m = curMission();
      s = m ? '; ' + m.id + ' — ' + m.title.en + '\n; ' + m.io.en + '\n\n  HLT\n' : SAMPLE;
    }
    CL.src = s;
  }

  function switchMission(id) {
    CL.mid = id; App.save.lastCpu = id; CL.testIdx = 0; CL.bp = {}; CL.hintSt = { level: 0 };
    loadSrc(); renderSub();
  }

  function setSub(s) { CL.sub = s; App.save.cpuSub = s; renderSub(); }

  function renderProgram(body) {
    var m = curMission(), E = CL.el = { };
    E.list0 = h('div', { class: 'mlist' });
    var left = h('div', { class: 'panel' }, h('h3', { text: t('mission') }), E.list0);
    // brief + requirements
    var brief = h('div', { class: 'brief' });
    if (m) {
      brief.appendChild(App.lessons.card('cpu', m));
      brief.appendChild(h('h3', { text: m.id + ' · ' + m.title[App.lang] }));
      brief.appendChild(h('p', { text: m.brief[App.lang] }));
      brief.appendChild(h('div', { class: 'mono dim', style: 'font-size:.82rem;direction:' + (App.lang === 'fa' ? 'rtl' : 'ltr'), text: m.io[App.lang] }));
      brief.appendChild(reqBox(m));
      brief.appendChild(App.help.hintsPanel('cpu', m, CL.hintSt, {
        getCfg: function () { return CL.cfg; },
        onLoad: function (code) { CL.src = code; App.save.src[srcKey()] = code; App.persist(); renderSub(); }
      }));
      brief.appendChild(h('div', { class: 'row', style: 'margin-top:6px' }, h('button', { class: 'ghost', text: '❓ ' + t('help'), onclick: function () { App.help.open('asm'); } })));
    } else {
      brief.appendChild(h('h3', { text: t('sandbox') }));
      brief.appendChild(h('p', { class: 'dim', text: t('asm_help') }));
      brief.appendChild(h('button', { class: 'ghost', text: '❓ ' + t('help'), onclick: function () { App.help.open('asm'); } }));
    }
    // editor
    E.gut = h('div', { class: 'gutter' }); E.pre = h('pre'); E.ta = h('textarea', { spellcheck: 'false', wrap: 'off', autocapitalize: 'off', autocomplete: 'off' });
    E.ta.value = CL.src;
    E.ta.setAttribute('data-kind', 'asm'); E.ta.setAttribute('aria-label', App.t('a11y_code'));
    if (CL.isa && CL.isa.ok) E.ta.setAttribute('data-words', CL.isa.list.map(function (o) { return o.m; }).join(' '));
    E.ta.addEventListener('input', function () {
      CL.src = E.ta.value; App.save.src[srcKey()] = CL.src; App.persist();
      CL.errors = []; drawEditor();
      clearTimeout(CL.deb); CL.deb = setTimeout(function () { reassemble(); }, 250);
    });
    E.ta.addEventListener('scroll', function () { E.pre.scrollTop = E.ta.scrollTop; E.pre.scrollLeft = E.ta.scrollLeft; E.gut.scrollTop = E.ta.scrollTop; });
    E.ta.addEventListener('keydown', function (e) {
      if (e.key === 'Tab') { e.preventDefault(); var s = E.ta.selectionStart, en = E.ta.selectionEnd; E.ta.setRangeText('  ', s, en, 'end'); E.ta.dispatchEvent(new Event('input')); }
    });
    E.gut.addEventListener('click', function (e) {
      var d = e.target.closest('[data-line]'); if (!d) return;
      var a = lineToAddr(+d.getAttribute('data-line')); if (a < 0) return;
      if (CL.bp[a]) delete CL.bp[a]; else CL.bp[a] = true; drawState();
    });
    var edwrap = h('div', { class: 'edwrap' }, E.gut, h('div', { class: 'edcol' }, E.pre, E.ta));
    E.errs = h('div', { class: 'err-list' });
    // controls
    E.bRun = h('button', { class: 'primary', text: '▶ ' + t('run'), onclick: startRun });
    E.bPause = h('button', { text: '⏸ ' + t('pause'), onclick: function () { stopRun(); drawState(); } });
    E.bStep = h('button', { text: '⏭ ' + t('stepb'), onclick: stepOnce });
    E.bReset = h('button', { text: '↺ ' + t('reset'), onclick: resetMachine });
    var speed = h('input', { type: 'range', min: 0, max: SPEEDS.length - 1, value: CL.speed, oninput: function (e) { CL.speed = +e.target.value; E.spl.textContent = SPEEDS[CL.speed] ? SPEEDS[CL.speed] + '/s' : 'MAX'; } });
    E.spl = h('span', { class: 'mono dim', text: SPEEDS[CL.speed] ? SPEEDS[CL.speed] + '/s' : 'MAX' });
    var ctrl = h('div', { class: 'ctrl' }, E.bRun, E.bPause, E.bStep, E.bReset, h('span', { class: 'dim', text: t('speed') }), speed, E.spl);
    // inputs
    var inputs;
    if (m) {
      E.tsel = h('select', { onchange: function (e) { CL.testIdx = +e.target.value; reassemble(); } },
        m.tests.map(function (tc, i) { return h('option', { value: i, selected: i === CL.testIdx, text: '#' + (i + 1) + '  ' + ((tc.input || []).length ? 'IN ' + tc.input.slice(0, 6).join(',') : '') + (tc.mem ? '  RAM ' + tc.mem.slice(0, 8).join(',') : '') }); }));
      inputs = h('div', { class: 'row' }, h('span', { class: 'dim', text: t('test_case') }), E.tsel);
    } else {
      inputs = h('div', { class: 'form', style: 'grid-template-columns:1fr 1fr' },
        h('label', null, t('in_t'), h('input', { type: 'text', value: CL.inText, oninput: function (e) { CL.inText = e.target.value; App.save.inText = CL.inText; App.persist(); clearTimeout(CL.deb2); CL.deb2 = setTimeout(function () { reassemble(); }, 250); } })),
        h('label', null, t('ram_init'), h('input', { type: 'text', value: CL.ramText, oninput: function (e) { CL.ramText = e.target.value; App.save.ramText = CL.ramText; App.persist(); clearTimeout(CL.deb2); CL.deb2 = setTimeout(function () { reassemble(); }, 250); } })));
    }
    var checkRow = m ? h('div', { class: 'row', 'data-tour': 'check', style: 'margin-top:8px' }, h('button', { class: 'good', text: '✔ ' + t('check'), onclick: check })) : null;
    E.res = App.live(h('div', { style: 'margin-top:8px' }));
    var mid = h('div', null, h('div', { class: 'panel' }, brief), h('div', { class: 'panel' }, h('h3', { text: t('editor') + ' — ' + CL.cfg.name }), edwrap, E.errs, ctrl, inputs, checkRow, E.res));
    // state
    E.stat = h('div', { class: 'statline' }); E.regs = h('div', { class: 'regs' }); E.flags = h('div', { class: 'flags' });
    E.leds = h('div', { class: 'ledrow' }); E.outs = h('div', { class: 'outlist' }); E.ram = h('div', { class: 'ramgrid' }); E.ramNav = h('div', { class: 'row', style: 'margin-top:4px;direction:ltr' });
    E.wv = App.wave.make();
    E.bRec = h('button', { 'data-wave-rec': '1', text: t('wv_record'), onclick: function () {
      if (!CL.asm || !CL.asm.ok) return; var tr = window.Wave.cpuTrace(CL.cfg, CL.asm, initFor(), 800); E.wv.show(tr); } });
    E.stackBox = h('div', { class: 'mono dim', style: 'direction:ltr;font-size:.8rem' }); E.list = h('div', { class: 'listing' }); E.dia = h('div', { class: 'dia-scroll' });
    E.list.addEventListener('click', function (e) {
      var d = e.target.closest('[data-addr]'); if (!d) return; var a = +d.getAttribute('data-addr');
      if (CL.bp[a]) delete CL.bp[a]; else CL.bp[a] = true; drawState();
    });
    var right = h('div', { class: 'stcol' },
      h('div', { class: 'panel' }, E.stat, h('div', { style: 'margin:8px 0' }, E.flags), h('h4', { text: t('regs_t') }), E.regs),
      h('div', { class: 'panel' }, h('h4', { text: t('out_t') }), E.leds, E.outs, h('h4', { style: 'margin-top:8px', text: t('stack_t') }), E.stackBox),
      h('div', { class: 'panel' }, h('h4', { text: t('ram_t') }), E.ram, E.ramNav),
      h('div', { class: 'panel' }, h('h4', { text: t('listing') }), E.list),
      h('div', { class: 'panel' }, h('h4', { text: t('diagram') }), E.dia),
      h('div', { class: 'panel', 'data-wave-panel': '1' }, h('div', { class: 'row' }, h('h4', { class: 'grow', text: '📈 ' + t('wv_title') }), E.bRec), E.wv));
    body.appendChild(h('div', { class: 'pgrid' }, left, mid, right));
    drawMissionList();
    reassemble();
  }

  function renderSub() {
    stopRun();
    var root = CL.root; root.innerHTML = '';
    recompute();
    var tabs = h('div', { class: 'subtabs' },
      h('button', { class: CL.sub === 'design' ? 'on' : '', text: '🛠 ' + t('sub_design'), onclick: function () { if (CL.sub !== 'design') setSub('design'); } }),
      h('button', { class: CL.sub === 'program' ? 'on' : '', text: '⌨ ' + t('sub_program'), onclick: function () { if (CL.sub !== 'program') setSub('program'); } }),
      h('span', { class: 'dim', text: CL.cfg.name + ' · ' + CL.cost.gates + ' ' + t('total_gates') }));
    root.appendChild(tabs);
    var body = h('div'); root.appendChild(body);
    CL.el = {}; CL.dStats = null;
    if (CL.sub === 'design') renderDesign(body); else renderProgram(body);
  }

  function mount(root) {
    var cfg = App.save.cfg ? CPU.normalize(App.save.cfg) : CPU.normalize(JSON.parse(JSON.stringify(CPU.PRESETS.classic8)));
    var mid = App.save.lastCpu || null;
    if (mid && !Missions.CPU.some(function (m) { return m.id === mid; })) mid = null;
    CL = { root: root, cfg: cfg, sub: App.save.cpuSub === 'program' ? 'program' : 'design', mid: mid, testIdx: 0, bp: {}, speed: 4, ramPage: 0, hintSt: { level: 0 },
      inText: App.save.inText || '5', ramText: App.save.ramText || '', errors: [], el: {}, running: false };
    loadSrc(); renderSub();
  }

  App.cpuLab = { mount: mount, unmount: function () { if (CL) { stopRun(); clearTimeout(CL.deb); clearTimeout(CL.deb2); } CL = null; } };
})();
