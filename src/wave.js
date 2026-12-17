/*
 * wave.js — waveform traces (CPU, PLC) and VCD export. No DOM. A trace is
 *   { title, unit: 'cycle'|'scan', end, signals: [{ name, kind: 'bit'|'bus'|'text'|'clk', bits, hidden, ch: [[t, value], ...] }] }
 * where `ch` lists the value changes: the value holds from time t until the next entry.
 */
(function (root, factory) {
  var isNode = typeof module === 'object' && module.exports;
  var api = factory(isNode ? require('./cpu.js') : root.CPU);
  if (isNode) module.exports = api; else root.Wave = api;
})(typeof self !== 'undefined' ? self : this, function (CPU) {
  'use strict';
  function ov(o) { return o && typeof o === 'object' ? o.v : o; }
  function Sig(name, kind, bits, hidden) { this.name = name; this.kind = kind; this.bits = bits || 1; this.hidden = !!hidden; this.ch = []; }
  Sig.prototype.set = function (t, v) { var l = this.ch[this.ch.length - 1]; if (!l) this.ch.push([t, v]); else if (l[1] !== v) { if (l[0] === t) l[1] = v; else this.ch.push([t, v]); } };
  function valueAt(sig, t) {
    var lo = 0, hi = sig.ch.length - 1, r = null;
    while (lo <= hi) { var mid = (lo + hi) >> 1; if (sig.ch[mid][0] <= t) { r = sig.ch[mid][1]; lo = mid + 1; } else hi = mid - 1; }
    return r;
  }

  // run the program on the player's CPU and record the state after every instruction
  function cpuTrace(cfg, asm, init, maxSteps) {
    var c = CPU.normalize(cfg), m = new CPU.Machine(c, asm, init || {}), limit = maxSteps || 600, i;
    var clk = new Sig('CLK', 'clk'), pc = new Sig('PC', 'bus', Math.max(1, Math.ceil(Math.log(Math.max(2, asm.words.length)) / Math.LN2))), ins = new Sig('INSTR', 'text'), opc = new Sig('OPCODE', 'bus', 8, true);
    var regs = [], nreg = Math.min(c.regs, 8), z = new Sig('Z', 'bit'), cf = new Sig('C', 'bit'), n = new Sig('N', 'bit'), out = new Sig('OUT', 'bus', c.bits);
    for (i = 0; i < nreg; i++) regs.push(new Sig('R' + i, 'bus', c.bits));
    function sample(t, label, op) { pc.set(t, m.pc); ins.set(t, label); opc.set(t, op); for (var k = 0; k < nreg; k++) regs[k].set(t, m.regs[k]); z.set(t, m.z); cf.set(t, m.c); n.set(t, m.n); }
    sample(0, 'reset', 0); out.set(0, 0); var lastOut = 0, steps = 0, t0;
    while (!m.halted && !m.error && steps < limit) {
      t0 = m.cycles; var d = m.dec[m.pc], label = d && d.e ? d.e.m : '?', op = d ? d.op : 0, outBefore = m.out.length;
      pc.set(t0, m.pc); ins.set(t0, label); opc.set(t0, op); m.step(); steps++;
      var tEnd = m.cycles;
      // the instruction executes during [t0, tEnd): its effects show at tEnd; the INSTR/PC rows show it while it runs
      sample(tEnd, m.halted ? 'halt' : m.error ? 'error' : '·', 0);
      if (m.out.length > outBefore) { lastOut = ov(m.out[m.out.length - 1]); out.set(tEnd, lastOut); }
    }
    var end = Math.max(m.cycles, 1);
    return { title: c.name, unit: 'cycle', end: end, signals: [clk, pc, ins].concat(regs, [z, cf, n, out, opc]), steps: steps, halted: m.halted, error: m.error, machine: m };
  }

  // PLC: hist = [{ I: mask, Q: mask, T: [done bits], C: [done bits] }, ...] one entry per scan
  function plcTrace(hist, io) {
    var sigs = [], nin = io.inn.length, nout = io.out.length, i, s;
    for (i = 0; i < nin; i++) sigs.push(new Sig(io.inn[i].split(' ')[0], 'bit'));
    for (i = 0; i < nout; i++) sigs.push(new Sig(io.out[i].split(' ')[0], 'bit'));
    var tn = {}, cn = {};
    hist.forEach(function (h, k) {
      for (i = 0; i < nin; i++) sigs[i].set(k, (h.I >> i) & 1);
      for (i = 0; i < nout; i++) sigs[nin + i].set(k, (h.Q >> i) & 1);
      (h.T || []).forEach(function (v, j) { if (v || tn[j]) { if (!tn[j]) { tn[j] = new Sig('T' + j, 'bit'); } tn[j].set(k, v); } });
      (h.C || []).forEach(function (v, j) { if (v || cn[j]) { if (!cn[j]) { cn[j] = new Sig('C' + j, 'bit'); } cn[j].set(k, v); } });
    });
    Object.keys(tn).forEach(function (j) { if (tn[j].ch[0] && tn[j].ch[0][0] > 0) tn[j].ch.unshift([0, 0]); sigs.push(tn[j]); });
    Object.keys(cn).forEach(function (j) { if (cn[j].ch[0] && cn[j].ch[0][0] > 0) cn[j].ch.unshift([0, 0]); sigs.push(cn[j]); });
    return { title: 'PLC', unit: 'scan', end: Math.max(1, hist.length), signals: sigs };
  }

  // Value Change Dump (open standard, readable by GTKWave and others)
  function toVCD(trace) {
    var out = ['$date', '  CPU Forge', '$end', '$version', '  CPU Forge waveform export', '$end', '$timescale 1ns $end', '$scope module ' + String(trace.title || 'top').replace(/[^\w]/g, '_') + ' $end'], ids = [], sigs = trace.signals.filter(function (s) { return s.kind !== 'text' && s.kind !== 'clk'; }), i;
    function id(k) { var s = '', n = k; do { s = String.fromCharCode(33 + (n % 90)) + s; n = Math.floor(n / 90) - 1; } while (n >= 0); return s; }
    sigs.forEach(function (s, k) { ids.push(id(k)); out.push('$var wire ' + (s.kind === 'bit' ? 1 : s.bits) + ' ' + ids[k] + ' ' + s.name + ' $end'); });
    out.push('$upscope $end', '$enddefinitions $end');
    var times = {}; sigs.forEach(function (s, k) { s.ch.forEach(function (c) { (times[c[0]] = times[c[0]] || []).push([k, c[1]]); }); });
    var order = Object.keys(times).map(Number).sort(function (a, b) { return a - b; }), lastT = order.length ? order[order.length - 1] : -1;
    order.forEach(function (t) {
      out.push('#' + t); times[t].forEach(function (e) { var s = sigs[e[0]]; out.push(s.kind === 'bit' ? e[1] + ids[e[0]] : 'b' + (e[1] >>> 0).toString(2) + ' ' + ids[e[0]]); });
    });
    if (trace.end > lastT) out.push('#' + trace.end); return out.join('\n') + '\n';
  }
  return { cpuTrace: cpuTrace, plcTrace: plcTrace, toVCD: toVCD, valueAt: valueAt, Sig: Sig };
});
