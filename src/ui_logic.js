/* ui_logic.js — Logic Lab: SVG circuit editor + mission checker (Eras 1-2). */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, Logic = window.Logic, Missions = window.Missions;
  var VW = 900, VH = 520;
  var LL = null; // state of the mounted lab
  App.missionOf.logic = function () { return LL && LL.mid; };

  function dims(n) {
    switch (n.type) {
      case 'IN': case 'CLK': return { w: 60, h: 36 };
      case 'OUT': return { w: 44, h: 44 };
      case 'HIGH': case 'LOW': return { w: 36, h: 28 };
      case 'NOT': return { w: 56, h: 40 };
      case 'DFF': return { w: 76, h: 72 };
      case 'BLK':
        var df = Logic.getLib()[n.blk], pins = df ? Math.max(df.ins.length, df.outs.length) : 1;
        return { w: Math.max(84, 28 + (df ? df.name.length : 3) * 9), h: Math.max(50, 22 * (pins + 1)) };
      default: return { w: 70, h: 50 };
    }
  }
  function inPort(n, k) { var d = dims(n), c = Logic.pinsOf(n); return { x: n.x, y: n.y + d.h * (k + 1) / (c + 1) }; }
  function outPort(n, k) { var d = dims(n), c = Logic.outsOf(n); k = k || 0; return { x: n.x + d.w, y: n.y + d.h * (k + 1) / (c + 1) }; }
  function hasOut(n) { return Logic.outsOf(n) > 0; }

  function curMission() { return LL.mid ? Missions.LOGIC.filter(function (m) { return m.id === LL.mid; })[0] : null; }
  function solvedStars(id) { var p = App.save.logic[id]; return p ? p.stars : 0; }
  function unlocked(i) { return Missions.isUnlocked(Missions.LOGIC, i, solvedStars, App.save.unlockAll); }

  // A pasted code or a whole shared link ("...#c=CODE") -> the bare code
  function codeFrom(text) {
    text = String(text || '').trim();
    var k = text.indexOf('#c=');
    if (k >= 0) { try { return decodeURIComponent(text.slice(k + 3)); } catch (e) { return text.slice(k + 3); } }
    return text;
  }
  // Called once at start-up with the "#c=" part of the address. Returns { ok:true } or { error: i18nKey }.
  App.prepareShare = function (code) {
    var pk = CircuitCode.peek(code);
    if (pk.error) return { error: 'cc_link_bad' };
    if (pk.mission) {
      var i = -1; Missions.LOGIC.forEach(function (m, k) { if (m.id === pk.mission) i = k; });
      if (i < 0) return { error: 'cc_link_bad' };
      if (!unlocked(i)) return { error: 'cc_link_locked' };
    }
    App.pendingShare = { code: code, mission: pk.mission || null };
    return { ok: true };
  };

  // ---- multi-selection (marquee / Shift+click), group drag, copy and paste ----
  var CLIP = null; // { nodes: [...], wires: [...] } - survives mission switches inside this page
  function multiIds() { return Object.keys(LL.multi || {}); }
  function selectedNodeIds() { // the group if there is one, else the single selected node
    var m = multiIds(); if (m.length) return m;
    return LL.sel && LL.sel.kind === 'node' ? [LL.sel.id] : [];
  }
  function setMulti(ids) {
    LL.multi = {}; ids.forEach(function (i) { LL.multi[i] = true; });
    if (ids.length === 1) { LL.sel = { kind: 'node', id: ids[0] }; LL.multi = {}; } else if (ids.length > 1) LL.sel = null;
  }
  function copySel() {
    var ids = selectedNodeIds().filter(function (id) { var n = nodeById(id); return n && !n.locked; });
    if (!ids.length) { App.toast(t('cp_none')); return; }
    var set = {}; ids.forEach(function (i) { set[i] = true; });
    CLIP = {
      nodes: ids.map(function (id) { var n = nodeById(id); return { id: n.id, type: n.type, x: n.x, y: n.y, name: n.name || '', value: n.value || 0, blk: n.blk }; }),
      wires: LL.circuit.wires.filter(function (w) { return set[w.from] && set[w.to]; }).map(function (w) { return { from: w.from, to: w.to, pin: w.pin, fp: w.fp || 0 }; })
    };
    App.toast(t('cp_copied').replace('%n', ids.length));
  }
  function pasteClip() {
    if (!CLIP || !CLIP.nodes.length) { App.toast(t('cp_empty')); return; }
    var map = {}, made = [], skipped = 0, c = LL.circuit;
    var hasClk = c.nodes.some(function (n) { return n.type === 'CLK'; });
    var minX = Math.min.apply(null, CLIP.nodes.map(function (n) { return n.x; })), minY = Math.min.apply(null, CLIP.nodes.map(function (n) { return n.y; }));
    CLIP.nodes.forEach(function (cn) {
      if (LL.mid && (cn.type === 'IN' || cn.type === 'OUT' || cn.type === 'CLK')) { skipped++; return; } // a mission's pins are fixed
      if (cn.type === 'CLK' && hasClk) { skipped++; return; }
      if (cn.type === 'BLK' && !Logic.getLib()[cn.blk]) { skipped++; return; }
      var d = dims(cn);
      var x = Math.max(10, Math.min(VW - d.w - 10, cn.x - minX + 60 + Math.round(((LL.pasteN || 0) % 5) * 10))), y = Math.max(10, Math.min(VH - d.h - 22, cn.y - minY + 60 + Math.round(((LL.pasteN || 0) % 5) * 10)));
      var props = {}; if (cn.type === 'BLK') props.blk = cn.blk;
      if (!LL.mid && (cn.type === 'IN' || cn.type === 'OUT')) props.name = autoName(cn.type);
      if (cn.type === 'CLK') props.name = 'CLK';
      if (cn.type === 'IN') props.value = cn.value;
      var n = Logic.addNode(c, cn.type, x, y, props); map[cn.id] = n.id; made.push(n.id);
    });
    CLIP.wires.forEach(function (w) { if (map[w.from] && map[w.to]) { try { Logic.addWire(c, map[w.from], map[w.to], w.pin, w.fp); } catch (e) { /* skip a wire that no longer fits */ } } });
    LL.pasteN = (LL.pasteN || 0) + 1;
    if (!made.length) { App.toast(t('cp_nothing')); return; }
    setMulti(made); structural(); drawLive();
    App.toast(t('cp_pasted').replace('%n', made.length) + (skipped ? ' ' + t('cp_skipped').replace('%n', skipped) : ''));
  }

  function ensureSim() {
    if (!LL.sim) { try { LL.sim = new Logic.Sim(LL.circuit); } catch (e) { LL.sim = null; } }
    return LL.sim;
  }
  // Undo / redo: `last` is the circuit as of the previous change, so every change pushes it onto the undo stack.
  var HIST_MAX = 80;
  function histReset() { LL.undo = []; LL.redo = []; LL.last = Logic.clone(LL.circuit); }
  function structural() {
    if (LL.last) { LL.undo.push(LL.last); if (LL.undo.length > HIST_MAX) LL.undo.shift(); LL.redo = []; }
    LL.last = Logic.clone(LL.circuit); LL.sim = null; LL.result = null; save(); histBtns();
  }
  function restore(c) { LL.circuit = c; LL.last = Logic.clone(c); LL.sim = null; LL.result = null; LL.sel = null; LL.multi = {}; LL.armed = null; save(); histBtns(); drawLive(); }
  function undo() { if (!LL.undo.length) return; LL.redo.push(Logic.clone(LL.circuit)); restore(LL.undo.pop()); }
  function redo() { if (!LL.redo.length) return; LL.undo.push(Logic.clone(LL.circuit)); restore(LL.redo.pop()); }
  function histBtns() {
    if (!LL.undoBtn) return;
    LL.undoBtn.disabled = !LL.undo.length; LL.redoBtn.disabled = !LL.redo.length;
  }
  function save() { App.save.circuits[LL.mid || 'sandbox'] = Logic.clone(LL.circuit); App.persist(); }

  function autoName(type) {
    var used = {}; LL.circuit.nodes.forEach(function (n) { if (n.name) used[n.name] = 1; });
    var i, name;
    if (type === 'IN') { for (i = 0; i < 26; i++) { name = String.fromCharCode(65 + i); if (!used[name]) return name; } }
    if (type === 'OUT') { for (i = 1; i < 100; i++) { name = 'Y' + i; if (!used[name]) return name; } }
    return null;
  }

  function loadCircuit() {
    var key = LL.mid || 'sandbox', saved = App.save.circuits[key], c = null;
    if (saved && saved.nodes && saved.wires) { c = Logic.clone(saved); }
    if (!c) c = LL.mid ? freshBoard() : Logic.create();
    LL.circuit = c; LL.sim = null; LL.result = null; LL.sel = null; LL.multi = {}; LL.addCount = 0; histReset(); fitZoom();
  }
  function isPhone() { return !!(window.matchMedia && window.matchMedia('(max-width: 760px)').matches); }
  // a new mission board: on a phone the lamps are placed closer to the switches (saved circuits and shared codes keep their own positions)
  function freshBoard() { return Missions.boardFor(curMission(), { narrow: isPhone() }); }
  // phones: until the player zooms by hand, show the circuit as large as the width allows (a board whose lamps are close needs less width)
  function fitZoom() {
    if (!isPhone() || App.save.zoomSet || !LL || !LL.circuit) return;
    var right = 0; LL.circuit.nodes.forEach(function (n) { right = Math.max(right, n.x + dims(n).w); });
    App.save.zoom = right ? Math.max(1, Math.min(2.2, Math.round(VW / (right + 30) * 10) / 10)) : 1;
    applyZoom();
  }

  // ---------------------------------------------------------------- drawing
  // ---------------------------------------------------------------- breadboard view (same places and pins, drawn as real parts)
  function breadBg() {
    var p = '<g pointer-events="none"><defs><pattern id="bbholes" width="20" height="20" patternUnits="userSpaceOnUse"><rect x="8" y="8" width="4.5" height="4.5" rx="1" fill="#8f897a"/></pattern></defs>' +
      '<rect x="0" y="0" width="' + VW + '" height="' + VH + '" fill="url(#bbholes)"/>';
    [[6, '#d24545'], [VH - 6, '#3a66c4']].forEach(function (r) { p += '<rect x="10" y="' + (r[0] - 1.5) + '" width="' + (VW - 20) + '" height="3" fill="' + r[1] + '" opacity=".75"/>'; });
    return p + '</g>';
  }
  function legs(d, ins, outs) {
    var s = '', k;
    for (k = 0; k < ins; k++) s += '<rect class="leg" x="-8" y="' + (d.h * (k + 1) / (ins + 1) - 3) + '" width="10" height="6" rx="1"/>';
    for (k = 0; k < outs; k++) s += '<rect class="leg" x="' + (d.w - 2) + '" y="' + (d.h * (k + 1) / (outs + 1) - 3) + '" width="10" height="6" rx="1"/>';
    return s;
  }
  function breadNode(n, d, on) {
    var cx = d.w / 2, cy = d.h / 2, g = legs(d, Logic.pinsOf(n), Logic.outsOf(n)), bd;
    function txt(cls, x, y, s, anchor) { return '<text class="' + cls + '" x="' + x + '" y="' + y + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + s + '</text>'; }
    if (n.type === 'IN') { // a toggle switch: lever up = 1
      var up = !!n.value;
      return g + '<rect class="swplate ' + (up ? 'swon' : 'swoff') + '" x="0" y="0" width="' + d.w + '" height="' + d.h + '" rx="6"/>' +
        '<rect class="swslot" x="3" y="6" width="12" height="' + (d.h - 12) + '" rx="6"/><circle class="lever' + (up ? ' up' : '') + '" cx="9" cy="' + (up ? 12 : d.h - 12) + '" r="7"/>' +
        txt('nodelabel sw', (d.w + 15) / 2, cy, App.esc(n.name || 'IN') + '=' + (up ? 1 : 0));
    }
    if (n.type === 'OUT') { // an LED
      return g + '<circle class="dome ' + (on ? 'on lampon' : 'off lampoff') + '" cx="' + cx + '" cy="' + cy + '" r="17"/><ellipse class="shine" cx="' + (cx - 6) + '" cy="' + (cy - 7) + '" rx="5" ry="3"/>' +
        txt('pinname under', cx, d.h + 10, App.esc(n.name || 'LED'), 'middle');
    }
    bd = n.type === 'BLK' ? Logic.getLib()[n.blk] : null;
    g += '<rect class="chip nodebody' + (n.type === 'BLK' ? ' blk' : '') + '" x="0" y="0" width="' + d.w + '" height="' + d.h + '" rx="4"/>' +
      '<path class="notch" d="M' + (cx - 7) + ' 0 a7 6 0 0 0 14 0 z"/>';
    if (n.type === 'BLK') {
      g += txt('nodelabel', cx, bd ? 16 : cy, App.esc(bd ? bd.name : '?'));
      if (bd) {
        bd.ins.forEach(function (pn, k) { g += txt('pinname', 10, d.h * (k + 1) / (bd.ins.length + 1) + 4, App.esc(pn.name)); });
        bd.outs.forEach(function (pn, k) { g += txt('pinname', d.w - 10, d.h * (k + 1) / (bd.outs.length + 1) + 4, App.esc(pn.name), 'end'); });
      }
    } else if (isGate(n.type)) {
      g += '<g class="chipsym" pointer-events="none" transform="translate(' + (d.w * 0.19) + ' ' + (d.h * 0.14) + ') scale(0.62)">' + gateSymbol(n.type, d.w, d.h) + '</g>' + txt('nodelabel chipname', cx, d.h - 7, n.type);
    } else if (n.type === 'CLK') g += txt('nodelabel', cx, cy, '⏱ ' + App.esc(n.name || 'CLK'));
    else {
      g += txt('nodelabel', cx, cy, n.type === 'HIGH' ? '+1' : n.type === 'LOW' ? 'GND' : n.type);
      if (n.type === 'DFF') g += txt('pinname', 9, d.h / 3 + 4, 'D') + txt('pinname', 9, 2 * d.h / 3 + 4, '&gt;') + txt('pinname', d.w - 14, cy + 4, 'Q');
    }
    return g;
  }

  // ---------------------------------------------------------------- standard (ANSI) gate symbols, drawn inside the part's box; pins stay where they were
  function gateSymbol(type, w, hh) {
    var inv = type === 'NOT' || type === 'NAND' || type === 'NOR' || type === 'XNOR', orish = /OR$/.test(type), xor = type === 'XOR' || type === 'XNOR';
    var x0 = Math.round(w * 0.17), e = Math.round(w * 0.83) - (inv ? 9 : 0), top = 3, bot = hh - 3, mid = hh / 2, L = e - x0, lead = '', body;
    var pins = type === 'NOT' ? [mid] : [hh / 3, 2 * hh / 3];
    pins.forEach(function (y) { lead += 'M0 ' + y + 'H' + (orish ? x0 + 5 : x0); });
    lead += 'M' + (inv ? e + 9 : e) + ' ' + mid + 'H' + w;
    if (type === 'NOT') body = 'M' + x0 + ' ' + top + 'L' + e + ' ' + mid + 'L' + x0 + ' ' + bot + 'Z';
    else if (orish) {
      var b = x0 + (xor ? 5 : 0), q = b + (e - b) * 0.55;
      body = 'M' + b + ' ' + top + 'Q' + q + ' ' + top + ' ' + e + ' ' + mid + 'Q' + q + ' ' + bot + ' ' + b + ' ' + bot + 'Q' + (b + 11) + ' ' + mid + ' ' + b + ' ' + top + 'Z';
    } else { var rx = L * 0.55; body = 'M' + x0 + ' ' + top + 'H' + (e - rx) + 'A' + rx + ' ' + (mid - top) + ' 0 0 1 ' + (e - rx) + ' ' + bot + 'H' + x0 + 'Z'; }
    return '<path class="lead" d="' + lead + '"/><path class="nodebody gate" data-gate="' + type + '" d="' + body + '"/>' +
      (xor ? '<path class="lead" d="M' + x0 + ' ' + top + 'Q' + (x0 + 11) + ' ' + mid + ' ' + x0 + ' ' + bot + '"/>' : '') +
      (inv ? '<circle class="nodebody gate bubble" cx="' + (e + 4.5) + '" cy="' + mid + '" r="4.5"/>' : '');
  }
  App.gateSymbol = gateSymbol;
  function isGate(type) { return /^(NOT|AND|OR|NAND|NOR|XOR|XNOR)$/.test(type); }
  function symNode(n, d) {
    var cx = d.w / 2, cy = d.h / 2, hit = '<rect x="0" y="0" width="' + d.w + '" height="' + d.h + '" fill="transparent"/>';
    if (isGate(n.type)) return hit + gateSymbol(n.type, d.w, d.h) + '<text class="pinname gname" text-anchor="middle" x="' + cx + '" y="' + (d.h + 10) + '">' + n.type + '</text>';
    if (n.type === 'HIGH') return hit + '<path class="lead" d="M' + d.w + ' ' + cy + 'H' + cx + 'V6M' + (cx - 11) + ' 6H' + (cx + 11) + '"/><text class="pinname" x="4" y="' + (d.h - 2) + '">1</text>';
    return hit + '<path class="lead" d="M' + d.w + ' ' + cy + 'H' + (cx - 4) + 'V18M' + (cx - 14) + ' 18H' + (cx + 6) + 'M' + (cx - 10) + ' 22.5H' + (cx + 2) + 'M' + (cx - 6) + ' 27H' + (cx - 2) + '"/><text class="pinname" x="4" y="10">0</text>';
  }

  function drawSvg() {
    var c = LL.circuit, sim = ensureSim(), out = [], i;
    function val(id, k) { return sim ? sim.valueOf(id, k) : 0; }
    function pinVal(n, k) {
      if (!sim) return 0;
      if (n.type === 'BLK') { var w = c.wires.filter(function (x) { return x.to === n.id && x.pin === k; })[0]; return w ? val(w.from, w.fp) : 0; }
      return sim.pin(sim.index[n.id], k);
    }
    var byId = {}; c.nodes.forEach(function (n) { byId[n.id] = n; });
    // value badges: the 0/1 carried by each wire, drawn at a size that stays readable at any zoom
    var showVals = !!App.save.vals && !!sim, fs = 12, badges = [];
    if (showVals) { var bw = LL.svg.getBoundingClientRect().width; fs = Math.max(11, Math.min(24, Math.round(11 / ((bw > 0 ? bw : VW * 0.5) / VW)))); }
    function badge(x, y, v) {
      var bwid = Math.round(fs * 1.5), bh = Math.round(fs * 1.3);
      badges.push('<g class="vbadge' + (v ? ' on' : '') + '" pointer-events="none"><rect x="' + Math.round(x - bwid / 2) + '" y="' + Math.round(y - bh / 2) + '" width="' + bwid + '" height="' + bh + '" rx="' + Math.round(bh / 3) + '"/>' +
        '<text x="' + Math.round(x) + '" y="' + Math.round(y + fs * 0.36) + '" text-anchor="middle" font-size="' + fs + '">' + (v ? 1 : 0) + '</text></g>');
    }
    var bread = !!App.save.bread;
    LL.svg.classList.toggle('bread', bread);
    if (bread) out.push(breadBg());
    c.wires.forEach(function (w, wi) {
      var a = byId[w.from], b = byId[w.to]; if (!a || !b) return;
      var p1 = outPort(a, w.fp), p2 = inPort(b, w.pin), dx = Math.max(40, Math.abs(p2.x - p1.x) / 2);
      var d = 'M' + p1.x + ' ' + p1.y + ' C' + (p1.x + dx) + ' ' + p1.y + ' ' + (p2.x - dx) + ' ' + p2.y + ' ' + p2.x + ' ' + p2.y;
      var cls = 'wire' + (bread ? ' j' + (wi % 5) : '') + (val(a.id, w.fp) ? ' on' : '') + (LL.sel && LL.sel.kind === 'wire' && LL.sel.id === w.id ? ' sel' : '');
      out.push('<path class="' + cls + '" d="' + d + '"/><path class="wirehit" data-wire="' + w.id + '" d="' + d + '"/>');
      if (showVals) badge((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, val(a.id, w.fp)); // a symmetric curve passes through the midpoint of its ends
    });
    c.nodes.forEach(function (n) {
      var d = dims(n), on = n.type === 'BLK' ? 0 : val(n.id), sel = (LL.sel && LL.sel.kind === 'node' && LL.sel.id === n.id) || !!(LL.multi && LL.multi[n.id]);
      var g = '<g class="node' + (sel ? ' sel' : '') + '" data-node="' + n.id + '" transform="translate(' + n.x + ' ' + n.y + ')">';
      if (bread) g += breadNode(n, d, on);
      else switch (n.type) {
        case 'IN':
          g += '<rect class="' + (n.value ? 'swon' : 'swoff') + '" stroke-width="2" x="0" y="0" width="' + d.w + '" height="' + d.h + '" rx="18"/>' +
            '<text class="nodelabel" x="' + (d.w / 2) + '" y="' + (d.h / 2) + '">' + App.esc(n.name || 'IN') + ' = ' + (n.value ? 1 : 0) + '</text>';
          break;
        case 'CLK':
          g += '<rect class="' + (on ? 'swon' : 'swoff') + '" stroke-width="2" x="0" y="0" width="' + d.w + '" height="' + d.h + '" rx="6"/>' +
            '<path class="lead" d="M8 25h6v-9h8v9h8v-9h8v9h6"/><text class="pinname" text-anchor="middle" x="' + (d.w / 2) + '" y="10">' + App.esc(n.name || 'CLK') + '</text>';
          break;
        case 'OUT':
          g += '<circle class="' + (on ? 'lampon' : 'lampoff') + '" stroke-width="2" cx="' + (d.w / 2) + '" cy="' + (d.h / 2) + '" r="15"/>' +
            '<text class="pinname" x="' + (d.w / 2) + '" y="' + (d.h + 10) + '" text-anchor="middle">' + App.esc(n.name || 'LED') + '</text>';
          break;
        case 'HIGH': case 'LOW':
          g += symNode(n, d);
          break;
        case 'BLK':
          var bd = Logic.getLib()[n.blk];
          g += '<rect class="nodebody blk" x="0" y="0" width="' + d.w + '" height="' + d.h + '" rx="8"/><text class="nodelabel" x="' + (d.w / 2) + '" y="' + (bd ? 12 : d.h / 2) + '">📦 ' + App.esc(bd ? bd.name : '?') + '</text>';
          if (bd) {
            bd.ins.forEach(function (pn, k) { g += '<text class="pinname" x="9" y="' + (d.h * (k + 1) / (bd.ins.length + 1) + 4) + '">' + App.esc(pn.name) + '</text>'; });
            bd.outs.forEach(function (pn, k) { g += '<text class="pinname" text-anchor="end" x="' + (d.w - 9) + '" y="' + (d.h * (k + 1) / (bd.outs.length + 1) + 4) + '">' + App.esc(pn.name) + '</text>'; });
          }
          break;
        default:
          if (isGate(n.type)) { g += symNode(n, d); break; }
          g += '<rect class="nodebody" x="0" y="0" width="' + d.w + '" height="' + d.h + '" rx="4"/><text class="nodelabel" x="' + (d.w / 2) + '" y="12">' + n.type + '</text>';
          if (n.type === 'DFF') {
            g += '<path class="lead" d="M0 ' + (2 * d.h / 3 - 6) + 'L10 ' + (2 * d.h / 3) + 'L0 ' + (2 * d.h / 3 + 6) + '"/><text class="pinname" x="9" y="' + (d.h / 3 + 4) + '">D</text><text class="pinname" x="' + (d.w - 14) + '" y="' + (d.h / 2 + 4) + '">Q</text>';
          }
      }
      g += '</g>';
      out.push(g);
      // ports are drawn in absolute coordinates so hit areas stay above wires
      var pc = Logic.pinsOf(n);
      for (i = 0; i < pc; i++) {
        var p = inPort(n, i), pv = pinVal(n, i);
        var hot = LL.wiring && LL.wiring.over === n.id + ':' + i, cand = LL.armed && LL.armed.from !== n.id;
        out.push('<circle class="port' + (pv ? ' on' : '') + (hot ? ' hot' : '') + (cand ? ' cand' : '') + '" cx="' + p.x + '" cy="' + p.y + '" r="' + (cand ? 8 : 5) + '" pointer-events="none"/>' +
          '<circle data-in="' + n.id + ':' + i + '" cx="' + p.x + '" cy="' + p.y + '" r="15" fill="transparent"/>');
      }
      for (var ko = 0, no = Logic.outsOf(n); ko < no; ko++) {
        var q = outPort(n, ko), ov = n.type === 'BLK' ? val(n.id, ko) : on;
        var isArmed = LL.armed && LL.armed.from === n.id && (LL.armed.fp || 0) === ko;
        out.push('<circle class="port' + (ov ? ' on' : '') + (isArmed ? ' armed' : '') + '" cx="' + q.x + '" cy="' + q.y + '" r="' + (isArmed ? 8 : 5) + '" pointer-events="none"/>' +
          '<circle data-out="' + n.id + '" data-fp="' + ko + '" cx="' + q.x + '" cy="' + q.y + '" r="15" fill="transparent"/>');
        if (showVals && n.type !== 'IN' && n.type !== 'OUT' && !c.wires.some(function (w2) { return w2.from === n.id && (w2.fp || 0) === ko; })) badge(q.x + fs, q.y, ov); // an output nothing is wired to yet
      }
    });
    if (LL.wiring) {
      var a = byId[LL.wiring.from];
      if (a) {
        var s = outPort(a, LL.wiring.fp), e = LL.wiring.pt;
        out.push('<path class="wire sel" stroke-dasharray="6 4" d="M' + s.x + ' ' + s.y + ' L' + e.x + ' ' + e.y + '"/>');
      }
    }
    if (LL.marq) { var mq = LL.marq; out.push('<rect class="marq" x="' + Math.min(mq.x0, mq.x1) + '" y="' + Math.min(mq.y0, mq.y1) + '" width="' + Math.abs(mq.x1 - mq.x0) + '" height="' + Math.abs(mq.y1 - mq.y0) + '" pointer-events="none"/>'); }
    LL.svg.innerHTML = out.concat(badges).join('');
  }

  function drawStats() {
    var m = curMission(), cst = Logic.cost(LL.circuit), box = LL.statsBox;
    box.innerHTML = '';
    var line = h('div', { class: 'row' },
      h('b', { text: cst.transistors + ' ' + t('transistors') }),
      h('span', { class: 'dim', text: '(' + cst.gates + ' ' + t('gates_used') + ')' }));
    box.appendChild(line);
    if (m) {
      var pct = Math.min(100, cst.transistors / (m.par * 1.5) * 100);
      box.appendChild(h('div', { class: 'meter' }, h('i', { class: cst.transistors > m.par ? 'over' : '', style: 'width:' + pct + '%' })));
      box.appendChild(h('div', { class: 'dim', style: 'font-size:.8rem', text: t('par') + ': ≤ ' + m.par + ' ' + t('transistors') }));
    }
    var sim = ensureSim();
    if (sim && sim.oscillating) box.appendChild(h('div', { class: 'msg warn', text: t('osc') }));
  }

  // Tutorial mission: a checklist that ticks itself from the live board state.
  function drawTutorial() {
    var box = LL.tutBox, m = curMission(); if (!box) return; box.innerHTML = '';
    if (!m || !m.tutorial) return;
    var c = LL.circuit, A = c.nodes.filter(function (n) { return n.name === 'A'; })[0], Y = c.nodes.filter(function (n) { return n.name === 'Y'; })[0];
    var typeOf = function (id) { var n = Logic.findNode(c, id); return n && n.type; };
    var s1 = c.nodes.some(function (n) { return n.type === 'NOT'; });
    var s2 = !!A && c.wires.some(function (w) { return w.from === A.id && typeOf(w.to) === 'NOT'; });
    var s3 = !!Y && c.wires.some(function (w) { return typeOf(w.from) === 'NOT' && w.to === Y.id; });
    var sim = ensureSim(), s4 = s2 && s3 && !!A && A.value === 1 && !!sim && sim.get('Y') === 0;
    var s5 = solvedStars(m.id) > 0;
    var steps = [
      [s1, t('tu1')], [s2, t('tu2')], [s3, t('tu3')], [s4, t('tu4')], [s5, t('tu5')]
    ], cur = steps.findIndex(function (x) { return !x[0]; });
    var list = h('ol', { class: 'tutlist' });
    steps.forEach(function (x, i) { list.appendChild(h('li', { class: (x[0] ? 'done' : '') + (i === cur ? ' now' : '') }, h('span', { class: 'ck', text: x[0] ? '✓' : String(i + 1) }), h('span', { text: x[1] }))); });
    // compact: the step to do now is one line, the full list is one tap away (keeps the board on the first screen)
    var doneN = steps.filter(function (x) { return x[0]; }).length;
    box.appendChild(h('div', { class: 'tutorial compact', 'data-tut': cur < 0 ? 'done' : String(cur) },
      h('div', { class: 'row tutnow' }, h('span', { class: 'ck now', text: cur < 0 ? '✓' : String(cur + 1) }), h('b', { class: 'grow', text: cur < 0 ? t('tu_done') : steps[cur][1] }), h('span', { class: 'dim', text: '🎓 ' + doneN + '/' + steps.length })),
      h('details', { class: 'tutall' }, h('summary', { text: t('tu_all') }), list)));
  }

  function drawLive() {
    drawSvg(); drawStats(); drawTutorial();
    if (!LL.mid) drawSandboxTable();
  }

  function drawSandboxTable() {
    var box = LL.resBox; box.innerHTML = '';
    var c = LL.circuit, ins = [], outs = [], hasDff = false;
    c.nodes.forEach(function (n) {
      if (n.type === 'IN' && n.name) ins.push(n.name);
      if (n.type === 'OUT' && n.name) outs.push(n.name);
      if (n.type === 'DFF' || n.type === 'CLK') hasDff = true;
    });
    if (hasDff || !ins.length || !outs.length || ins.length > 6) return;
    var rows;
    try { rows = Logic.truthTable(c, ins, outs); } catch (e) { return; }
    var tb = h('table', { class: 'tbl' });
    tb.appendChild(h('tr', null, ins.map(function (n) { return h('th', { text: n }); }), outs.map(function (n) { return h('th', { text: n }); })));
    rows.forEach(function (r) { tb.appendChild(h('tr', null, r.in.concat(r.out).map(function (v) { return h('td', { class: 'm', text: String(v) }); }))); });
    box.appendChild(h('h3', { text: t('truth') }));
    box.appendChild(tb);
  }

  // ---------------------------------------------------------------- interaction
  function svgPt(e) {
    var r = LL.svg.getBoundingClientRect();
    return { x: (e.clientX - r.left) * VW / r.width, y: (e.clientY - r.top) * VH / r.height };
  }
  function nodeById(id) { return Logic.findNode(LL.circuit, id); }

  function onDown(e) {
    var tg = e.target, el;
    var p = svgPt(e);
    if (LL.armed) { // tap-to-wire: a source dot was tapped before; this tap picks the target
      if ((el = tg.closest('[data-in]'))) { var qa = el.getAttribute('data-in').split(':'); connectArmed(qa[0], +qa[1]); e.preventDefault(); return; }
      if (!tg.closest('[data-out]')) {
        var nbA = tg.closest('[data-node]'), tnA = nbA && nodeById(nbA.getAttribute('data-node'));
        if (tnA && tnA.id !== LL.armed.from && Logic.pinsOf(tnA) > 0) { connectArmed(tnA.id, freePin(tnA)); e.preventDefault(); return; }
        LL.armed = null; drawSvg(); // a tap anywhere else cancels, then it works as usual
      }
    }
    if ((el = tg.closest('[data-out]'))) {
      if (LL.armed && LL.armed.from === el.getAttribute('data-out') && (LL.armed.fp || 0) === +(el.getAttribute('data-fp') || 0)) { LL.armed = null; drawSvg(); e.preventDefault(); return; } // tap the source again: cancel
      LL.armed = null;
      LL.wiring = { from: el.getAttribute('data-out'), fp: +(el.getAttribute('data-fp') || 0), pt: p, over: null, t0: { x: e.clientX, y: e.clientY }, moved: false };
      LL.svg.setPointerCapture(e.pointerId); LL.sel = null; LL.multi = {}; drawSvg(); e.preventDefault(); return;
    }
    if ((el = tg.closest('[data-in]'))) {
      var parts = el.getAttribute('data-in').split(':'), pin = +parts[1];
      var existing = LL.circuit.wires.filter(function (w) { return w.to === parts[0] && w.pin === pin; })[0];
      if (existing) { // pick the wire up again: re-route it or drop it into empty space to delete it
        Logic.removeWire(LL.circuit, existing.id);
        LL.wiring = { from: existing.from, fp: existing.fp || 0, pt: p, over: null, rewire: true };
        LL.svg.setPointerCapture(e.pointerId); structural(); drawLive(); e.preventDefault();
      }
      return;
    }
    if ((el = tg.closest('[data-wire]'))) { LL.sel = { kind: 'wire', id: el.getAttribute('data-wire') }; LL.multi = {}; drawSvg(); return; }
    if ((el = tg.closest('[data-node]'))) {
      var n = nodeById(el.getAttribute('data-node'));
      if (e.shiftKey || e.ctrlKey || e.metaKey || LL.selMode) { // add to / remove from the group (selection mode = the touch way)
        var ids = selectedNodeIds(), at = ids.indexOf(n.id);
        if (at >= 0) ids.splice(at, 1); else ids.push(n.id);
        setMulti(ids); if (!ids.length) LL.sel = null; drawSvg(); e.preventDefault(); return;
      }
      if (LL.multi && LL.multi[n.id] && multiIds().length > 1) { // drag the whole group
        var orig = {}; multiIds().forEach(function (id) { var m = nodeById(id); if (m) orig[id] = { x: m.x, y: m.y }; });
        LL.drag = { id: n.id, group: orig, dx: 0, dy: 0, moved: false, sx: p.x, sy: p.y };
        LL.svg.setPointerCapture(e.pointerId); e.preventDefault(); return;
      }
      LL.multi = {};
      LL.sel = { kind: 'node', id: n.id };
      LL.drag = { id: n.id, dx: p.x - n.x, dy: p.y - n.y, moved: false, sx: p.x, sy: p.y };
      LL.svg.setPointerCapture(e.pointerId); drawSvg(); e.preventDefault(); return;
    }
    LL.sel = null; if (!(e.shiftKey || e.ctrlKey || e.metaKey || LL.selMode)) LL.multi = {};
    if ((e.pointerType === 'mouse' && e.button === 0) || LL.selMode) { LL.marq = { x0: p.x, y0: p.y, x1: p.x, y1: p.y }; LL.svg.setPointerCapture(e.pointerId); drawSvg(); return; }
    drawSvg();
    var w = LL.svg.parentNode; // empty space: on touch screens a drag pans the zoomed board
    if (e.pointerType !== 'mouse' && w.scrollWidth > w.clientWidth + 2) {
      LL.pan = { x: e.clientX, y: e.clientY, sl: w.scrollLeft, st: w.scrollTop, w: w };
      try { LL.svg.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
    }
  }

  function setZoom(d) {
    var z = Math.max(1, Math.min(3, (App.save.zoom || 1) + d)); App.save.zoom = z; App.save.zoomSet = true; App.persist(); applyZoom();
  }
  // two fingers on the board: pinch to zoom, keeping the point between the fingers where it is. Listeners run in the capture
  // phase so that the one-finger handlers (wire, drag, pan) never see the second finger.
  function pinchSetup(svg) {
    var pts = {}, dist = function () { var k = Object.keys(pts); return Math.hypot(pts[k[0]].x - pts[k[1]].x, pts[k[0]].y - pts[k[1]].y) || 1; };
    var mid = function () { var k = Object.keys(pts); return { x: (pts[k[0]].x + pts[k[1]].x) / 2, y: (pts[k[0]].y + pts[k[1]].y) / 2 }; };
    function stop(e) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); }
    svg.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'touch') return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (Object.keys(pts).length === 2) {
        LL.wiring = LL.drag = LL.marq = LL.pan = LL.armed = null; LL.swallow = true; // the first finger's gesture is abandoned
        var w = svg.parentNode, r = svg.getBoundingClientRect(), m = mid();
        LL.pinch = { d0: dist(), z0: App.save.zoom || 1, w: w, fx: (m.x - r.left) / r.width, fy: (m.y - r.top) / r.height };
        drawSvg(); stop(e);
      } else if (LL.swallow) stop(e);
    }, true);
    svg.addEventListener('pointermove', function (e) {
      if (pts[e.pointerId]) { pts[e.pointerId].x = e.clientX; pts[e.pointerId].y = e.clientY; }
      if (LL.pinch && Object.keys(pts).length >= 2) {
        var pc = LL.pinch, z = Math.max(1, Math.min(3, pc.z0 * dist() / pc.d0)), m = mid(), wr = pc.w.getBoundingClientRect();
        App.save.zoom = z; applyZoom();
        var r2 = svg.getBoundingClientRect();
        pc.w.scrollLeft += (r2.left + pc.fx * r2.width) - m.x; pc.w.scrollTop += (r2.top + pc.fy * r2.height) - m.y; // the point under the fingers stays put
        stop(e);
      } else if (LL.swallow) stop(e);
    }, true);
    function lift(e) {
      if (e.pointerType !== 'touch') return;
      var was = !!pts[e.pointerId]; delete pts[e.pointerId];
      if (LL.pinch) { App.save.zoomSet = true; App.persist(); LL.pinch = null; }
      if (LL.swallow) { if (!Object.keys(pts).length) LL.swallow = false; if (was) stop(e); }
    }
    svg.addEventListener('pointerup', lift, true); svg.addEventListener('pointercancel', lift, true);
  }
  // full screen for the workbench (parts palette, board, buttons) so a phone can use the whole screen for wiring
  function setFull(on) {
    LL.full = !!on; if (LL.bench) LL.bench.classList.toggle('full', LL.full);
    document.documentElement.classList.toggle('benchfull', LL.full);
    if (LL.fullBtn) { LL.fullBtn.textContent = LL.full ? '✕ ' + t('full_exit') : '⛶ ' + t('full'); LL.fullBtn.setAttribute('aria-pressed', LL.full ? 'true' : 'false'); }
    if (LL.full) {
      if (!LL.onResize) LL.onResize = function () { if (LL && LL.full) applyZoom(); };
      window.addEventListener('resize', LL.onResize);
      if (isPhone() && window.innerHeight > window.innerWidth && !LL.rotHint) { LL.rotHint = true; App.toast(t('rotate_hint')); }
      try { var so = window.screen && window.screen.orientation; if (so && so.lock) { var pr = so.lock('landscape'); if (pr && pr.catch) pr.catch(function () { /* not allowed here: the tip above still applies */ }); } } catch (e) { /* no orientation lock */ }
    } else {
      if (LL.onResize) window.removeEventListener('resize', LL.onResize);
      try { var so2 = window.screen && window.screen.orientation; if (so2 && so2.unlock) so2.unlock(); } catch (e) { /* ignore */ }
    }
    applyZoom();
  }
  function applyZoom() {
    if (!LL || !LL.svg) return;
    var z = App.save.zoom || 1, w = LL.svg.parentNode;
    if (LL.full && w && w.clientWidth > 0 && w.clientHeight > 0) {
      // full screen: until the player zooms by hand, fit the parts that are on the board into the box (width and height);
      // after that, zoom 1 = the whole board fits and the player's zoom is applied on top
      var px;
      if (App.save.zoomSet) px = Math.min(w.clientWidth, w.clientHeight * VW / VH) * z;
      else {
        var right = 300, bottom = 200; LL.circuit.nodes.forEach(function (n) { var d = dims(n); right = Math.max(right, n.x + d.w + 30); bottom = Math.max(bottom, n.y + d.h + 40); });
        px = VW * Math.min(w.clientWidth / right, w.clientHeight / bottom);
      }
      LL.svg.style.width = Math.round(px) + 'px';
    } else LL.svg.style.width = Math.round(z * 100) + '%';
    if (App.save.vals && LL.circuit) drawSvg(); // value badges keep a readable size at every zoom
  }

  function edgeScroll(e) { // phones: keep dragging near the edge of a zoomed board to scroll it
    var w = LL.svg && LL.svg.parentNode; if (!w || w.scrollWidth <= w.clientWidth + 2) return;
    var r = w.getBoundingClientRect();
    if (e.clientX < r.left + 24) w.scrollLeft -= 16; else if (e.clientX > r.right - 24) w.scrollLeft += 16;
  }

  function freePin(tn) { // the first input pin with no wire; if all are taken, pin 0 (it will be replaced)
    for (var k = 0, pc = Logic.pinsOf(tn); k < pc; k++) if (!LL.circuit.wires.some(function (w) { return w.to === tn.id && w.pin === k; })) return k;
    return 0;
  }
  function connectArmed(to, pin) {
    var a = LL.armed; LL.armed = null;
    try { Logic.addWire(LL.circuit, a.from, to, pin, a.fp); } catch (er) { App.toast(er.message); }
    structural(); drawLive();
  }

  function onMove(e) {
    if (LL.pan) { LL.pan.w.scrollLeft = LL.pan.sl - (e.clientX - LL.pan.x); LL.pan.w.scrollTop = LL.pan.st - (e.clientY - LL.pan.y); return; }
    if (LL.wiring || LL.drag) edgeScroll(e);
    var p = svgPt(e);
    if (LL.marq) { LL.marq.x1 = p.x; LL.marq.y1 = p.y; drawSvg(); return; }
    if (LL.drag && LL.drag.group) {
      var gd = LL.drag, gx = Math.round((p.x - gd.sx) / 10) * 10, gy = Math.round((p.y - gd.sy) / 10) * 10;
      if (Math.abs(p.x - gd.sx) + Math.abs(p.y - gd.sy) > 4) gd.moved = true;
      if (gd.moved) {
        var lo = { x: -1e9, y: -1e9 }, hi = { x: 1e9, y: 1e9 };
        Object.keys(gd.group).forEach(function (id) { var m = nodeById(id), dm = dims(m), o = gd.group[id]; // one shared offset so the group keeps its shape
          lo.x = Math.max(lo.x, 10 - o.x); hi.x = Math.min(hi.x, VW - dm.w - 10 - o.x); lo.y = Math.max(lo.y, 10 - o.y); hi.y = Math.min(hi.y, VH - dm.h - 22 - o.y); });
        gx = Math.max(lo.x, Math.min(hi.x, gx)); gy = Math.max(lo.y, Math.min(hi.y, gy));
        Object.keys(gd.group).forEach(function (id) { var m = nodeById(id); m.x = gd.group[id].x + gx; m.y = gd.group[id].y + gy; });
        drawSvg();
      }
      return;
    }
    if (LL.wiring) {
      LL.wiring.pt = p;
      if (LL.wiring.t0 && Math.abs(e.clientX - LL.wiring.t0.x) + Math.abs(e.clientY - LL.wiring.t0.y) > 10) LL.wiring.moved = true;
      var under = document.elementFromPoint(e.clientX, e.clientY), el = under && under.closest ? under.closest('[data-in]') : null;
      LL.wiring.over = el ? el.getAttribute('data-in') : null;
      drawSvg();
    } else if (LL.drag) {
      var n = nodeById(LL.drag.id), d = dims(n);
      if (Math.abs(p.x - LL.drag.sx) + Math.abs(p.y - LL.drag.sy) > 4) LL.drag.moved = true;
      if (LL.drag.moved) {
        n.x = Math.max(10, Math.min(VW - d.w - 10, Math.round((p.x - LL.drag.dx) / 10) * 10));
        n.y = Math.max(10, Math.min(VH - d.h - 22, Math.round((p.y - LL.drag.dy) / 10) * 10));
        drawSvg();
      }
    }
  }

  function onUp(e) {
    if (LL.pan) { LL.pan = null; return; }
    if (LL.marq) {
      var mq = LL.marq; LL.marq = null;
      var x0 = Math.min(mq.x0, mq.x1), x1 = Math.max(mq.x0, mq.x1), y0 = Math.min(mq.y0, mq.y1), y1 = Math.max(mq.y0, mq.y1);
      if (x1 - x0 + y1 - y0 > 8) {
        var keep = (e.shiftKey || e.ctrlKey || e.metaKey || LL.selMode) ? selectedNodeIds() : [];
        LL.circuit.nodes.forEach(function (n) { var d = dims(n); if (n.x < x1 && n.x + d.w > x0 && n.y < y1 && n.y + d.h > y0 && keep.indexOf(n.id) < 0) keep.push(n.id); });
        setMulti(keep); if (!keep.length) LL.sel = null;
      }
      drawSvg(); return;
    }
    if (LL.drag && LL.drag.group) {
      var gd = LL.drag; LL.drag = null;
      if (gd.moved) { LL.undo.push(LL.last); if (LL.undo.length > HIST_MAX) LL.undo.shift(); LL.redo = []; LL.last = Logic.clone(LL.circuit); save(); histBtns(); }
      drawLive(); return;
    }
    if (LL.wiring && LL.wiring.t0 && !LL.wiring.moved && !LL.wiring.rewire) { // a tap, not a drag: pick this dot as the source
      LL.armed = { from: LL.wiring.from, fp: LL.wiring.fp }; LL.wiring = null; drawSvg(); App.toast(t('wire_armed')); return;
    }
    if (LL.wiring) {
      var under = document.elementFromPoint(e.clientX, e.clientY), el = under && under.closest ? under.closest('[data-in]') : null, done = false;
      if (!el && under && under.closest) { // dropped on a gate body: use the first free input pin
        var nb = under.closest('[data-node]');
        if (nb) {
          var tn = nodeById(nb.getAttribute('data-node')), pc = Logic.pinsOf(tn), free = -1;
          for (var k = 0; k < pc; k++) if (!LL.circuit.wires.some(function (w) { return w.to === tn.id && w.pin === k; })) { free = k; break; }
          if (pc > 0) { try { Logic.addWire(LL.circuit, LL.wiring.from, tn.id, free < 0 ? 0 : free, LL.wiring.fp); done = true; } catch (er) { App.toast(er.message); } }
        }
      } else if (el) {
        var q = el.getAttribute('data-in').split(':');
        try { Logic.addWire(LL.circuit, LL.wiring.from, q[0], +q[1], LL.wiring.fp); done = true; } catch (er2) { App.toast(er2.message); }
      }
      LL.wiring = null;
      structural(); drawLive();
      return;
    }
    if (LL.drag) {
      var d = LL.drag; LL.drag = null;
      var n = nodeById(d.id);
      if (!d.moved) {
        if (n.type === 'IN') { n.value = n.value ? 0 : 1; var s = ensureSim(); if (s) s.update((function () { var o = {}; o[n.id] = n.value; return o; })()); save(); }
        else if (n.type === 'CLK') pulse();
      } else { LL.undo.push(LL.last); if (LL.undo.length > HIST_MAX) LL.undo.shift(); LL.redo = []; LL.last = Logic.clone(LL.circuit); save(); histBtns(); }
      drawLive();
    }
  }

  function pulse() {
    var s = ensureSim(); if (!s) return;
    var clk = LL.circuit.nodes.filter(function (n) { return n.type === 'CLK'; })[0];
    if (!clk) { App.toast(App.lang === 'fa' ? 'کلاکی روی برد نیست' : 'No clock on the board'); return; }
    try { s.pulse(clk.id); } catch (e) { /* ignore */ }
    drawLive();
  }

  function deleteSel() {
    var grp = multiIds();
    if (grp.length) {
      var gone = 0, kept = 0;
      grp.forEach(function (id) { var n = nodeById(id); if (!n) return; if (n.locked) kept++; else { Logic.removeNode(LL.circuit, id); gone++; } });
      LL.multi = {}; LL.sel = null;
      if (kept) App.toast(t('cp_locked').replace('%n', kept));
      if (gone) { structural(); drawLive(); } else drawSvg();
      return;
    }
    if (!LL.sel) return;
    if (LL.sel.kind === 'wire') Logic.removeWire(LL.circuit, LL.sel.id);
    else {
      var n = nodeById(LL.sel.id);
      if (n && n.locked) { App.toast(App.lang === 'fa' ? 'این قطعه جزو مأموریت است و حذف نمی‌شود' : 'This part belongs to the mission and cannot be deleted'); return; }
      if (n) Logic.removeNode(LL.circuit, n.id);
    }
    LL.sel = null; structural(); drawLive();
  }

  // First spot on a grid where the new part (plus room for its dots and wires) overlaps nothing.
  function freeSpot(type, extra) {
    var d = dims(Object.assign({ type: type }, extra || {})), nodes = LL.circuit.nodes, x, y;
    for (x = 170; x <= 720; x += 100) {
      for (y = 30; y <= 450; y += 70) {
        var clash = nodes.some(function (n) {
          var e = dims(n);
          return x < n.x + e.w + 24 && x + d.w + 24 > n.x && y < n.y + e.h + 22 && y + d.h + 22 > n.y;
        });
        if (!clash && y + d.h <= VH - 12 && x + d.w <= VW - 12) return { x: x, y: y };
      }
    }
    var k = LL.addCount; // board is full: fall back to a staggered spot
    return { x: 240 + (k % 6) * 60, y: 70 + (k % 7) * 55 };
  }

  function addPart(type, extra) {
    var spot = freeSpot(type, extra), x = spot.x, y = spot.y;
    LL.addCount++;
    var props = extra ? Object.assign({}, extra) : {};
    if (!LL.mid && (type === 'IN' || type === 'OUT')) props.name = autoName(type);
    if (!LL.mid && type === 'CLK') {
      if (LL.circuit.nodes.some(function (n) { return n.type === 'CLK'; })) { App.toast(App.lang === 'fa' ? 'یک کلاک کافی است' : 'One clock is enough'); return; }
      props.name = 'CLK';
    }
    var n = Logic.addNode(LL.circuit, type, x, y, props);
    LL.sel = { kind: 'node', id: n.id };
    structural(); drawLive();
  }

  // ---------------------------------------------------------------- checking
  function check() {
    var m = curMission(); if (!m) return;
    var r = Missions.checkLogic(m, LL.circuit);
    LL.result = r;
    var n = (r.achievements.correct ? 1 : 0) + (r.achievements.lean ? 1 : 0);
    if (LL.circuit.sol) n = Math.min(n, 1); // placed by the "build the solution" button
    var prev = App.save.logic[m.id] || { stars: 0, best: null };
    if (n >= prev.stars) {
      App.save.logic[m.id] = { stars: Math.max(n, prev.stars), best: r.ok && !LL.circuit.sol ? Math.min(prev.best || 1e9, r.transistors) : prev.best };
    }
    App.persist();
    showResult();
    drawMissionList(); drawTutorial();
    if (r.ok) { App.toast(t('solved') + ' ' + App.stars(n, 2)); App.won(n, prev.stars); } else App.won(0, 0);
  }

  function showResult() {
    var box = LL.resBox, r = LL.result, m = curMission();
    if (!r) { if (LL.mid) box.innerHTML = ''; return; } // sandbox keeps its live truth table
    box.innerHTML = '';
    box.appendChild(h('h3', { text: t('results') || '' }));
    r.messages.forEach(function (x) { box.appendChild(h('div', { class: 'msg bad', text: App.msg(x) })); });
    r.warnings.slice(0, 3).forEach(function (x) { box.appendChild(h('div', { class: 'msg warn', text: App.msg(x) })); });
    if (r.rows.length) {
      var tb = h('table', { class: 'tbl' }), head = h('tr');
      if (m.kind === 'comb') {
        m.inputs.forEach(function (x) { head.appendChild(h('th', { text: x })); });
        m.outputs.forEach(function (x) { head.appendChild(h('th', { text: x + ' ' + t('expected') })); });
        m.outputs.forEach(function (x) { head.appendChild(h('th', { text: x + ' ' + t('got') })); });
        head.appendChild(h('th', { text: '' }));
        tb.appendChild(head);
        var shown = r.rows, wrongN = r.rows.filter(function (x) { return !x.ok; }).length;
        if (r.rows.length > 24) { // big truth tables: show only the first wrong rows
          shown = r.rows.filter(function (x) { return !x.ok; }).slice(0, 12);
          box.appendChild(h('div', { class: 'dim', text: r.rows.length + ' ' + t('rows_summary') + (wrongN ? ' · ' + wrongN + ' ' + t('rows_wrong') : ' ✓') }));
        }
        shown.forEach(function (row) {
          tb.appendChild(h('tr', { class: row.ok ? 'pass' : 'fail' },
            row.in.concat(row.expect, row.got).map(function (v) { return h('td', { class: 'm', text: String(v) }); }),
            h('td', { text: row.ok ? '✓' : '✗' })));
        });
      } else {
        head.appendChild(h('th', { text: t('step') }));
        head.appendChild(h('th', { text: 'in' }));
        m.outputs.forEach(function (x) { head.appendChild(h('th', { text: x })); });
        head.appendChild(h('th', { text: '' }));
        tb.appendChild(head);
        r.rows.forEach(function (row) {
          var setTxt = Object.keys(row.set).map(function (k) { return k + '=' + row.set[k]; }).join(' ') + (row.clock ? ' ⏱' : '');
          tb.appendChild(h('tr', { class: row.ok ? 'pass' : 'fail' },
            h('td', { class: 'm', text: String(row.step) }), h('td', { class: 'm', text: setTxt || '—' }),
            row.expect.map(function (v, k) { return h('td', { class: 'm', text: v === null ? String(row.got[k]) : (row.got[k] === v ? String(v) : v + ' ≠ ' + row.got[k]) }); }),
            h('td', { text: row.ok ? '✓' : '✗' })));
        });
      }
      if (tb.children.length > 1) box.appendChild(h('div', { style: 'overflow-x:auto;max-width:100%' }, tb));
    }
    if (r.ok) box.appendChild(h('div', { class: 'msg good', text: '✓ ' + t('solved') }));
    if (r.ok && LL.circuit.sol) box.appendChild(h('div', { class: 'msg warn', 'data-sol-star': '1', text: App.t('h_sol_star') }));
    box.appendChild(h('div', null,
      h('span', { class: 'badge' + (r.achievements.correct ? ' on' : ''), text: (r.achievements.correct ? '★ ' : '☆ ') + t('ach_correct') }),
      h('span', { class: 'badge' + (r.achievements.lean ? ' on' : ''), text: (r.achievements.lean ? '★ ' : '☆ ') + t('ach_lean') + ' · ' + r.transistors + '/' + m.par })));
    if (r.ok) {
      var rec = App.save.logic[m.id], best = rec && rec.best ? rec.best : r.transistors, idx = Missions.LOGIC.indexOf(m), nx = null, j;
      for (j = idx + 1; j < Missions.LOGIC.length; j++) if (unlocked(j)) { nx = Missions.LOGIC[j]; break; }
      var pct = Math.max(6, Math.min(100, Math.round(100 * Math.min(best, m.par) / Math.max(best, m.par))));
      box.appendChild(h('div', { class: 'bestbar', 'data-best': String(best) },
        h('div', { class: 'dim', style: 'font-size:.82rem', text: t('best_t') + ': ' + best + ' · ' + t('par_t') + ': ' + m.par }),
        h('div', { class: 'bar' }, h('i', { style: 'width:' + pct + '%' }))));
      if (nx) box.appendChild(h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'primary', 'data-next': nx.id, text: t('next_m') + ': ' + nx.id + ' · ' + nx.title[App.lang] + ' →', onclick: function () { switchMission(nx.id); } })));
    }
  }

  // ---- share a circuit as a text code (copy / paste, no server) ----
  function shareBox() {
    var ta = h('textarea', { rows: 3, 'aria-label': App.t('a11y_circuit'), 'data-code': '1', placeholder: t('cc_ph'), style: 'width:100%;font-family:ui-monospace,monospace;font-size:.78rem;unicode-bidi:plaintext;text-align:start' });
    var msg = h('div', { class: 'dim', style: 'font-size:.82rem;min-height:1.2em', 'data-ccmsg': '1' });
    function say(k, bad) { msg.textContent = t(k); msg.style.color = bad ? '#ff8b8b' : ''; }
    return h('details', { class: 'sharebox', style: 'margin-top:8px' },
      h('summary', { text: '🔗 ' + t('cc_title') }),
      h('div', { class: 'row', style: 'margin:6px 0' },
        h('button', { 'data-cc-copy': '1', text: '📋 ' + t('cc_copy'), onclick: function () {
          var e = CircuitCode.encode(LL.mid || '', LL.circuit);
          if (e.error) { say('cc_err_' + e.error, true); return; }
          ta.value = e.code; ta.select();
          App.copy(e.code);
          say('cc_copied');
        } }),
        h('button', { 'data-cc-link': '1', text: '🔗 ' + t('cc_link'), onclick: function () {
          var e = CircuitCode.encode(LL.mid || '', LL.circuit);
          if (e.error) { say('cc_err_' + e.error, true); return; }
          var url = location.href.split('#')[0] + '#c=' + encodeURIComponent(e.code);
          ta.value = url; App.copy(url); say('cc_linked');
        } }),
        h('button', { 'data-cc-load': '1', text: '📥 ' + t('cc_load'), onclick: function () {
          var board = LL.mid ? Missions.boardFor(curMission()) : null;
          var d = CircuitCode.decode(codeFrom(ta.value), LL.mid || '', board);
          if (!d.ok) { say('cc_err_' + d.error, true); return; }
          LL.circuit = d.circuit; LL.sel = null; fitZoom(); structural(); drawLive(); say('cc_loaded'); App.sfx && App.sfx('ok');
        } })),
      ta, msg);
  }

  // ---------------------------------------------------------------- layout
  function drawMissionList() {
    var box = LL.listBox; box.innerHTML = '';
    box.appendChild(h('button', { class: 'mitem' + (!LL.mid ? ' on' : ''), onclick: function () { switchMission(null); } }, h('span', { text: '🧪 ' + t('sandbox') })));
    [1, 2, 'B'].forEach(function (era) {
      box.appendChild(h('h4', { text: t('era' + era) }));
      Missions.LOGIC.forEach(function (m, i) {
        if (m.era !== era) return;
        var ok = unlocked(i), st = solvedStars(m.id);
        box.appendChild(h('button', {
          class: 'mitem' + (LL.mid === m.id ? ' on' : '') + (ok ? (st >= 2 ? ' s-done' : st >= 1 ? ' s-part' : '') : ' lock'), title: ok ? '' : t('locked'),
          onclick: function () { if (ok) switchMission(m.id); else App.toast(t('locked')); }
        }, h('span', { text: (m.optional ? '✦ ' : '') + m.id + ' · ' + m.title[App.lang] }), h('span', { class: 'st', text: ok ? App.stars(st, 2) : '🔒' })));
      });
    });
  }

  function drawBrief() {
    var m = curMission(), box = LL.briefBox; box.innerHTML = ''; LL.lessonBox.innerHTML = '';
    if (LL.goalLine) LL.goalLine.textContent = m && m.brief ? String(m.brief[App.lang] || '').replace(/<[^>]+>/g, '') : '';
    var narrow = !!(window.matchMedia && window.matchMedia('(max-width: 760px)').matches);
    var helpBtn = h('button', { class: 'ghost', 'aria-label': t('help'), text: narrow ? '❓' : '❓ ' + t('help'), onclick: function () { App.help.open('logic'); } });
    if (!m) { box.appendChild(h('div', { class: 'brief' }, h('div', { class: 'row' }, h('h3', { class: 'grow', text: t('sandbox') }), helpBtn), h('p', { text: t('sandbox_note') })));
      box.appendChild(App.synthPanel(function (c) {
        if (LL.circuit.nodes.length && !window.confirm(t('sy_replace'))) return;
        LL.circuit = c; LL.sel = null; structural(); drawLive();
      }));
      box.appendChild(App.benchPanel(function () { return LL.circuit; }));
      box.appendChild(App.puzzlePanel(function () { return LL.circuit; }, function (c) { LL.circuit = c; LL.sel = null; structural(); drawLive(); }));
      box.appendChild(App.aluPanel(function () { return LL.circuit; }));
      box.appendChild(App.fsmPanel(function (c) {
        if (LL.circuit.nodes.length && !window.confirm(t('sy_replace'))) return;
        LL.circuit = c; LL.sel = null; structural(); drawLive();
      }));
      return; }
    var lesson = App.lessons.card('logic', m); LL.lessonBox.appendChild(lesson);
    var lessonBtn = lesson.tagName === 'DETAILS' ? h('button', { class: 'ghost', 'data-lesson-go': m.id, 'aria-label': t('les_go'), text: narrow ? '📘' : '📘 ' + t('les_go'), onclick: function () { lesson.open = true; lesson.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }) : null;
    box.appendChild(h('div', { class: 'brief' }, h('div', { class: 'row' }, h('h3', { class: 'grow', text: m.id + ' · ' + m.title[App.lang] }), lessonBtn, helpBtn), briefP(m),
      h('div', { class: 'dim allowedrow', style: 'font-size:.82rem', text: t('allowed') + ': ' + m.allowed.join(' ') }),
      App.help.hintsPanel('logic', m, LL.hintSt, RefLogic.has(m.id) ? { onBoard: loadSolution } : null)));
    if (m.id === 'B6') box.appendChild(App.aluPanel(function () { return LL.circuit; }));
  }

  function loadSolution() {
    var m = curMission(); if (!m || !RefLogic.has(m.id)) return;
    if (LL.circuit.wires.length && !window.confirm(App.t('h_confirm_replace'))) return;
    var s = RefLogic.solve(m.id);
    Object.keys(s.blocks).forEach(function (k) { App.save.blocks[k] = s.blocks[k]; }); Logic.setLib(App.save.blocks);
    s.circuit.sol = true; LL.circuit = s.circuit; LL.sel = null; LL.multi = {}; LL.armed = null;
    App.rlog({ k: 'hint', m: m.id, l: 3 });
    structural(); drawPalette(); drawLive(); fitZoom(); App.toast(App.t('h_onboard_done'));
    if (LL.svg.scrollIntoView) LL.svg.parentNode.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  // on a phone a long brief is cut to three lines with a "more" button, so the board is on the first screen
  function briefP(m) {
    var txt = m.brief[App.lang], p = h('p', { class: 'clampable', text: txt });
    if (txt.length < 110) return p;
    var b = h('button', { class: 'ghost more', 'data-brief-more': '1', text: t('more'), onclick: function () { var o = p.classList.toggle('open'); b.textContent = o ? t('less') : t('more'); } });
    return h('div', null, p, b);
  }

  function drawPalette() {
    var m = curMission(), box = LL.palBox; box.innerHTML = '';
    var gates = m ? m.allowed : Object.keys(Logic.GATES);
    gates.forEach(function (g) {
      var btn = h('button', { onclick: function () { addPart(g); } });
      if (isGate(g)) btn.innerHTML = '<svg class="palsym" viewBox="0 0 70 50" width="28" height="20" aria-hidden="true">' + gateSymbol(g, 70, 50) + '</svg>';
      btn.appendChild(document.createTextNode(g)); box.appendChild(btn);
    });
    drawBlocksPalette(box);
    if (m && m.era === 'B') [['HIGH', 'p_high'], ['LOW', 'p_low']].forEach(function (x) { box.appendChild(h('button', { class: 'ghost', text: '+ ' + t(x[1]), onclick: function () { addPart(x[0]); } })); });
    if (!m) {
      [['IN', 'p_in'], ['OUT', 'p_out'], ['CLK', 'p_clk'], ['HIGH', 'p_high'], ['LOW', 'p_low']].forEach(function (x) {
        box.appendChild(h('button', { class: 'ghost', text: '+ ' + t(x[1]), onclick: function () { addPart(x[0]); } }));
      });
    }
  }

  function drawBlocksPalette(box) {
    var lib = App.save.blocks, ids = Object.keys(lib), m0 = curMission();
    // blocks are an idea for later: the first missions (and the tutorial) do not show the row, so the board is higher on the screen
    if (m0 && !ids.length && Missions.LOGIC.indexOf(m0) < 5) return;
    box.appendChild(h('div', { class: 'blkrow', title: t('blk_hint') },
      h('b', { text: '📦 ' + t('blk_title') }),
      h('button', { class: 'ghost', 'data-pack': '1', text: t('blk_pack'), onclick: packCircuit })));
    ids.forEach(function (id) {
      var d = lib[id];
      box.appendChild(h('span', { class: 'blkchip', 'data-blk': id },
        h('button', { text: '📦 ' + d.name, title: d.ins.map(function (x) { return x.name; }).join(',') + ' → ' + d.outs.map(function (x) { return x.name; }).join(','), onclick: function () { addPart('BLK', { blk: id }); } }),
        h('button', { class: 'ghost x', text: '✕', title: t('blk_del'), onclick: function () { if (window.confirm(t('blk_del'))) { delete lib[id]; Logic.setLib(lib); App.persist(); structural(); drawPalette(); drawLive(); } } })));
    });
  }

  function packCircuit() {
    var m = curMission(), def = (m ? m.title[App.lang] : (App.lang === 'fa' ? 'بلوک' : 'Block'));
    var name = window.prompt(t('blk_name'), def.slice(0, 18)); if (!name) return;
    try {
      var b = Logic.makeBlock(LL.circuit, name.trim().slice(0, 24));
      App.save.blocks[b.id] = b; Logic.setLib(App.save.blocks); App.persist();
      App.toast(t('blk_saved')); drawPalette();
    } catch (er) { App.toast(er.code ? t('blk_' + er.code) : er.message); }
  }

  function switchMission(id) {
    if (LL.circuit) save();
    LL.mid = id; App.save.lastLogic = id; LL.hintSt = { level: 0 }; LL.checkBtn.hidden = !id; loadCircuit(); histBtns();
    drawMissionList(); drawBrief(); drawPalette(); drawLive(); showResult();
    if (id) { LL.resBox.innerHTML = ''; }
  }

  function mount(root) {
    Logic.setLib(App.save.blocks);
    LL = { mid: App.save.lastLogic || null, circuit: null, sim: null, sel: null, wiring: null, armed: null, drag: null, result: null, addCount: 0, hintSt: { level: 0 } };
    if (LL.mid && !Missions.LOGIC.some(function (m) { return m.id === LL.mid; })) LL.mid = null;
    var ps = App.pendingShare; App.pendingShare = null;
    if (ps) LL.mid = ps.mission; // a shared link decides the mission
    else if (!LL.mid && !App.save.lastLogic && !Object.keys(App.save.logic).length) LL.mid = 'T0'; // brand-new player starts with the tutorial
    var svgNS = 'http://www.w3.org/2000/svg';
    LL.svg = document.createElementNS(svgNS, 'svg');
    LL.svg.setAttribute('class', 'cv'); LL.svg.setAttribute('viewBox', '0 0 ' + VW + ' ' + VH);
    LL.svg.setAttribute('tabindex', '0'); LL.svg.setAttribute('role', 'application');
    LL.svg.setAttribute('aria-label', App.lang === 'en' ? 'Circuit board. Keyboard: [ and ] select a part, arrows move it, Enter flips a switch, W starts a wire, Delete removes, question mark for help.' : 'تختهٔ مدار. کیبورد: [ و ] انتخاب قطعه، فلش‌ها جابه‌جایی، Enter زدن کلید، W شروع سیم، Delete حذف، علامت سؤال برای راهنما.');
    LL.svg.addEventListener('keydown', onBoardKey);
    pinchSetup(LL.svg);
    LL.svg.addEventListener('pointerdown', onDown); LL.svg.addEventListener('pointermove', onMove);
    LL.svg.addEventListener('pointerup', onUp);
    LL.svg.addEventListener('pointercancel', function () { LL.pan = null; LL.wiring = null; LL.drag = null; LL.armed = null; drawSvg(); });
    LL.listBox = h('div', { class: 'mlist' });
    LL.briefBox = h('div', { 'data-brief-side': '1' }); LL.lessonBox = h('div', { 'data-lesson-box': '1' }); LL.tutBox = h('div'); LL.palBox = h('div', { class: 'pal' });
    LL.statsBox = h('div'); LL.resBox = App.live(h('div'));
    var left = h('div', { class: 'panel' }, h('h3', { text: t('mission') }), LL.listBox);
    var center = h('div', null,
      LL.briefBox, LL.tutBox,
      LL.bench = h('div', { class: 'bench' },
      LL.goalLine = h('div', { class: 'benchgoal' }),
      h('div', { class: 'row benchpal', style: 'margin-bottom:6px' }, h('h4', { text: t('palette') }), LL.palBox),
      h('div', { class: 'cvwrap' }, LL.svg),
      h('div', { class: 'row zoombar' },
        LL.checkBtn = h('button', { class: 'primary boardcheck', 'data-board-check': '1', text: '✔ ' + t('check'), onclick: function () {
          if (LL.full) setFull(false);
          check();
          if (isPhone() && LL.result && LL.resBox.scrollIntoView) LL.resBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); // the table is further down
        } }),
        h('button', { class: 'ghost', text: '🔍−', onclick: function () { setZoom(-0.4); } }), h('button', { class: 'ghost', text: '🔍+', onclick: function () { setZoom(0.4); } }),
        LL.breadBtn = h('button', { class: 'ghost', 'data-bread': '1', 'aria-pressed': App.save.bread ? 'true' : 'false', title: t('bread_hint'), text: '🔌 ' + t('bread'), onclick: function () {
          App.save.bread = !App.save.bread; App.persist(); LL.breadBtn.setAttribute('aria-pressed', App.save.bread ? 'true' : 'false'); drawSvg(); } }),
        LL.valsBtn = h('button', { class: 'ghost', 'data-vals': '1', 'aria-pressed': App.save.vals ? 'true' : 'false', title: t('vals_hint'), text: '0/1 ' + t('vals'), onclick: function () {
          App.save.vals = !App.save.vals; App.persist(); LL.valsBtn.setAttribute('aria-pressed', App.save.vals ? 'true' : 'false'); drawSvg(); } }),
        LL.fullBtn = h('button', { class: 'ghost fullbtn', 'data-full': '1', 'aria-pressed': 'false', text: '⛶ ' + t('full'), onclick: function () { setFull(!LL.full); } }),
        h('span', { class: 'dim', style: 'font-size:.75rem', text: t('zoom_hint') })),
      h('div', { class: 'row benchact', style: 'margin-top:8px' },
        LL.undoBtn = h('button', { class: 'ghost', 'data-undo': '1', title: 'Ctrl+Z', text: '↶ ' + t('undo'), onclick: undo }),
        LL.redoBtn = h('button', { class: 'ghost', 'data-redo': '1', title: 'Ctrl+Y', text: '↷ ' + t('redo'), onclick: redo }),
        LL.selBtn = h('button', { class: 'ghost selmode', 'data-selmode': '1', 'aria-pressed': LL.selMode ? 'true' : 'false', title: t('selmode_hint'), text: '☑ ' + t('selmode'), onclick: function () {
          LL.selMode = !LL.selMode; LL.selBtn.setAttribute('aria-pressed', LL.selMode ? 'true' : 'false'); LL.armed = null;
          App.toast(t(LL.selMode ? 'selmode_on' : 'selmode_off')); drawSvg();
        } }),
        h('button', { onclick: deleteSel, text: '🗑 ' + t('del') }),
        h('button', { onclick: pulse, text: '⏱ ' + t('pulse') }),
        h('button', { class: 'ghost', text: t('clear'), onclick: function () { LL.circuit = LL.mid ? freshBoard() : Logic.create(); LL.sel = null; structural(); drawLive(); fitZoom(); } }),
        h('span', { class: 'dim grow', style: 'font-size:.8rem', text: t('hint_wire') }))),
      h('div', { class: 'dim', 'data-hint-kb': '1', style: 'font-size:.76rem;margin-top:4px', text: t('hint_kb') }),
      shareBox(),
      LL.lessonBox);
    var right = h('div', null, h('div', { class: 'panel', 'data-tour': 'stats' }, LL.statsBox),
    h('div', { class: 'panel', style: 'margin-top:12px' }, LL.resBox));
    root.appendChild(h('div', { class: 'lab' }, left, center, right));
    // wide screens: the mission text sits in the side column, so the board and its Check button fit on a laptop screen
    var wide = window.matchMedia('(min-width:1151px)');
    var placeBrief = function () {
      if (!LL || !LL.briefBox || !center.isConnected) { wide.removeEventListener('change', placeBrief); return; }
      if (wide.matches) right.insertBefore(LL.briefBox, right.firstChild); else center.insertBefore(LL.briefBox, center.firstChild);
    };
    wide.addEventListener('change', placeBrief); placeBrief();
    // phones start with the whole board in view (an old 1.5x default pushed the output lamp off screen); zooming in is the player's choice
    if (!App.save.zoomSet) App.save.zoom = 1;
    applyZoom();
    loadCircuit();
    if (ps) {
      var d0 = CircuitCode.decode(ps.code, LL.mid || '', LL.mid ? Missions.boardFor(curMission()) : null);
      if (d0.ok) { LL.circuit = d0.circuit; LL.sel = null; App.save.lastLogic = LL.mid; App.toast(t('cc_link_ok')); }
      else App.toast(t(d0.error === 'mission' ? 'cc_link_bad' : 'cc_err_' + d0.error));
    }
    LL.checkBtn.hidden = !LL.mid; histBtns(); drawMissionList(); drawBrief(); drawPalette(); drawLive();
  }

  // ---------------------------------------------------------------- keyboard on the board
  // Focus the board (Tab), then: [ ] select a part · e / Shift+E select a wire · arrows move (Shift = big step)
  // Enter / Space flips a switch or pulses the clock · w starts a wire, [ ] pick the target part, Up/Down the pin,
  // Enter connects, Esc cancels · Delete removes · ? reads the help aloud. Every step is announced.
  function say2(en, fa) { App.announce(App.lang === 'en' ? en : fa); }
  function sortedNodes() { return LL.circuit.nodes.slice().sort(function (a, b) { return a.x - b.x || a.y - b.y || (a.id < b.id ? -1 : 1); }); }
  function describeNode(n) {
    var ins = Logic.pinsOf(n), wired = LL.circuit.wires.filter(function (w) { return w.to === n.id; }).length, nm = (n.name ? n.name + ' ' : '') + n.type, sim = ensureSim(), v = '';
    if (sim && n.type !== 'BLK' && Logic.outsOf(n) > 0) v = sim.valueOf(n.id) ? 1 : 0;
    return App.lang === 'en'
      ? nm + (ins ? ', ' + wired + ' of ' + ins + ' inputs wired' : '') + (v !== '' ? ', output ' + v : '') + (n.locked ? ', part of the mission' : '')
      : nm + (ins ? '، ' + wired + ' از ' + ins + ' ورودی وصل است' : '') + (v !== '' ? '، خروجی ' + v : '') + (n.locked ? '، جزو مأموریت' : '');
  }
  function cycleNode(dir) {
    var list = sortedNodes(); if (!list.length) { say2('The board is empty', 'تخته خالی است'); return; }
    var i = LL.sel && LL.sel.kind === 'node' ? list.findIndex(function (n) { return n.id === LL.sel.id; }) : -1;
    i = i < 0 ? (dir > 0 ? 0 : list.length - 1) : (i + dir + list.length) % list.length;
    LL.sel = { kind: 'node', id: list[i].id }; drawSvg(); App.announce((i + 1) + '/' + list.length + ': ' + describeNode(list[i]));
  }
  function cycleWire(dir) {
    var ws = LL.circuit.wires; if (!ws.length) { say2('No wires yet', 'هنوز سیمی نیست'); return; }
    var i = LL.sel && LL.sel.kind === 'wire' ? ws.findIndex(function (w) { return w.id === LL.sel.id; }) : -1;
    i = i < 0 ? (dir > 0 ? 0 : ws.length - 1) : (i + dir + ws.length) % ws.length;
    var w = ws[i], a = nodeById(w.from), b = nodeById(w.to);
    LL.sel = { kind: 'wire', id: w.id }; drawSvg();
    App.announce((i + 1) + '/' + ws.length + ': ' + (a ? (a.name || a.type) : '?') + ' → ' + (b ? (b.name || b.type) : '?') + (App.lang === 'en' ? ', pin ' : '، پایه ') + (w.pin + 1));
  }
  function kbMove(dx, dy) {
    var n = LL.sel && LL.sel.kind === 'node' ? nodeById(LL.sel.id) : null; if (!n) { say2('Select a part first with [ or ]', 'اول با [ یا ] یک قطعه انتخاب کن'); return; }
    if (n.locked) { say2('This part belongs to the mission and cannot be moved', 'این قطعه جزو مأموریت است و جابه‌جا نمی‌شود'); return; }
    var d = dims(n), nx = Math.max(10, Math.min(VW - d.w - 10, n.x + dx)), ny = Math.max(10, Math.min(VH - d.h - 22, n.y + dy));
    if (nx === n.x && ny === n.y) return;
    if (!LL.kbBurst) { LL.undo.push(LL.last); if (LL.undo.length > HIST_MAX) LL.undo.shift(); LL.redo = []; LL.kbBurst = true; }
    n.x = nx; n.y = ny; drawSvg();
    clearTimeout(LL.kbTimer);
    LL.kbTimer = setTimeout(function () { if (!LL) return; LL.kbBurst = false; LL.last = Logic.clone(LL.circuit); save(); histBtns(); }, 600);
  }
  function kbWireTargets() { return sortedNodes().filter(function (n) { return n.id !== LL.wiring.from && Logic.pinsOf(n) > 0; }); }
  function kbWireShow() {
    var w = LL.wiring, tn = w.targets[w.ti]; if (!tn) return;
    var p = inPort(tn, w.pin); w.pt = p; w.over = tn.id + ':' + w.pin; drawSvg();
    App.announce((App.lang === 'en' ? 'Wire to ' : 'سیم به ') + (tn.name || tn.type) + (App.lang === 'en' ? ', pin ' : '، پایهٔ ') + (w.pin + 1) + (App.lang === 'en' ? ' of ' : ' از ') + Logic.pinsOf(tn));
  }
  function kbWireKey(e) {
    var w = LL.wiring, k = e.key;
    if (k === 'Escape') { LL.wiring = null; drawSvg(); say2('Wire cancelled', 'سیم لغو شد'); return true; }
    if (k === ']' || k === 'ArrowRight' || k === '[' || k === 'ArrowLeft') {
      var dir = (k === ']' || k === 'ArrowRight') ? 1 : -1; w.ti = (w.ti + dir + w.targets.length) % w.targets.length; w.pin = 0; kbWireShow(); return true;
    }
    if (k === 'ArrowDown' || k === 'ArrowUp') {
      var tn = w.targets[w.ti], pc = Logic.pinsOf(tn); w.pin = (w.pin + (k === 'ArrowDown' ? 1 : pc - 1)) % pc; kbWireShow(); return true;
    }
    if (k === 'Enter' || k === ' ') {
      var t2 = w.targets[w.ti];
      try { Logic.addWire(LL.circuit, w.from, t2.id, w.pin, w.fp); LL.wiring = null; structural(); drawLive(); say2('Wire connected', 'سیم وصل شد'); }
      catch (er) { App.announce(er.message); }
      return true;
    }
    return false;
  }
  function onBoardKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key, step = e.shiftKey ? 50 : 10, handled = true;
    if (LL.wiring && LL.wiring.kb) { if (kbWireKey(e)) { e.preventDefault(); } return; }
    if (k === ']' || k === 'PageDown') cycleNode(1);
    else if (k === '[' || k === 'PageUp') cycleNode(-1);
    else if (k === 'e') cycleWire(1);
    else if (k === 'E') cycleWire(-1);
    else if (k === 'ArrowLeft') kbMove(-step, 0);
    else if (k === 'ArrowRight') kbMove(step, 0);
    else if (k === 'ArrowUp') kbMove(0, -step);
    else if (k === 'ArrowDown') kbMove(0, step);
    else if (k === 'Enter' || k === ' ') {
      var n = LL.sel && LL.sel.kind === 'node' ? nodeById(LL.sel.id) : null;
      if (!n) { say2('Select a part first with [ or ]', 'اول با [ یا ] یک قطعه انتخاب کن'); }
      else if (n.type === 'IN') { n.value = n.value ? 0 : 1; var sm = ensureSim(); if (sm) sm.update((function () { var o = {}; o[n.id] = n.value; return o; })()); save(); drawLive(); App.announce((n.name || 'IN') + ' = ' + n.value); }
      else if (n.type === 'CLK') { pulse(); say2('Clock pulse', 'پالس کلاک'); }
      else say2('Only switches and the clock can be pressed', 'فقط کلیدها و کلاک را می‌شود زد');
    }
    else if (k === 'w' || k === 'W') {
      var src = LL.sel && LL.sel.kind === 'node' ? nodeById(LL.sel.id) : null;
      if (!src || !hasOut(src)) { say2('Select a part that has an output first', 'اول قطعه‌ای را که خروجی دارد انتخاب کن'); }
      else {
        LL.wiring = { from: src.id, fp: 0, pt: outPort(src, 0), over: null, kb: true, targets: [], ti: -1, pin: 0 };
        LL.wiring.targets = kbWireTargets();
        if (!LL.wiring.targets.length) { LL.wiring = null; say2('No part to connect to', 'قطعه‌ای برای وصل‌کردن نیست'); }
        else { LL.wiring.ti = 0; say2('Wiring from ' + (src.name || src.type) + '. [ ] choose the target, Up/Down the pin, Enter connects, Esc cancels.', 'سیم از ' + (src.name || src.type) + '. [ ] هدف، بالا/پایین پایه، Enter وصل می‌کند، Esc لغو.'); kbWireShow(); }
      }
    }
    else if (k === 'Escape') { LL.sel = null; LL.multi = {}; drawSvg(); say2('Selection cleared', 'انتخاب پاک شد'); }
    else if (k === '?' || k === '/') say2('Keyboard help. Bracket keys select a part, E selects a wire, arrows move the selected part, Enter flips a switch or pulses the clock, W starts a wire from the selected part, Delete removes the selection, Escape clears.', 'راهنمای کیبورد. کلیدهای کروشه قطعه را انتخاب می‌کنند، E سیم را، فلش‌ها قطعهٔ انتخاب‌شده را جابه‌جا می‌کنند، Enter کلید را می‌زند یا کلاک را پالس می‌دهد، W از قطعهٔ انتخاب‌شده سیم شروع می‌کند، Delete حذف می‌کند و Escape انتخاب را پاک می‌کند.');
    else handled = false;
    if (handled) e.preventDefault();
  }

  document.addEventListener('keydown', function (e) {
    if (!LL || App.tab !== 'logic') return;
    var tg = e.target && e.target.tagName;
    if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return;
    var k = (e.key || '').toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') { if (e.shiftKey) redo(); else undo(); e.preventDefault(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'y') { redo(); e.preventDefault(); return; }
    if (e.key === 'Escape' && LL.armed) { LL.armed = null; drawSvg(); return; }
    if (e.key === 'Escape' && !LL.wiring && (LL.sel || multiIds().length)) { LL.sel = null; LL.multi = {}; drawSvg(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'c') { copySel(); e.preventDefault(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'v') { pasteClip(); e.preventDefault(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'a') { setMulti(LL.circuit.nodes.filter(function (n) { return !n.locked; }).map(function (n) { return n.id; })); drawSvg(); e.preventDefault(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { deleteSel(); e.preventDefault(); }
  });

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && LL && LL.full) setFull(false); });
  App.logicLab = { mount: mount, unmount: function () { if (LL && LL.circuit) save(); document.documentElement.classList.remove('benchfull'); LL = null; } };
})();
