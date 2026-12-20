/*
 * circuitcode.js — share a logic-lab circuit as a short text code (copy / paste, no server). No DOM.
 *   encode(missionId, circuit) -> { code } | { error }
 *   decode(code, missionId, board) -> { ok, circuit, mission } | { error, ... }
 * The code is "CFC1." + base64url(JSON) + "." + checksum. Packed blocks are not shared (they live in the
 * sender's library). The receiver's own locked board (A, B, Y ...) must match the sender's.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./logic.js'));
  else root.CircuitCode = factory(root.Logic);
})(typeof self !== 'undefined' ? self : this, function (Logic) {
  'use strict';
  var PREFIX = 'CFC1.', MAX_NODES = 160, MAX_WIRES = 400, MAX_LEN = 60000;
  function b64(str) {
    var bytes = typeof Buffer !== 'undefined' ? Buffer.from(str, 'utf8').toString('base64') : btoa(unescape(encodeURIComponent(str)));
    return bytes.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    return typeof Buffer !== 'undefined' ? Buffer.from(s, 'base64').toString('utf8') : decodeURIComponent(escape(atob(s)));
  }
  function check(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 46656; return h.toString(36); }

  function encode(mission, c) {
    if (Logic.hasBlocks(c)) return { error: 'blocks' };
    var o = {
      m: mission || '',
      n: c.nodes.map(function (n) { var r = [n.id, n.type, Math.round(n.x), Math.round(n.y)]; if (n.name) r.push(n.name); else if (n.locked) r.push(''); if (n.locked) r.push(1); return r; }),
      w: c.wires.map(function (w) { var r = [w.from, w.to, w.pin]; if (w.fp) r.push(w.fp); return r; })
    };
    var body = b64(JSON.stringify(o));
    return { code: PREFIX + body + '.' + check(body) };
  }

  // Which mission is this code for? (no board needed) -> { mission } | { error }
  function peek(code) {
    code = String(code || '').replace(/\s+/g, '');
    if (code.length > MAX_LEN || code.indexOf(PREFIX) !== 0) return { error: 'format' };
    var parts = code.slice(PREFIX.length).split('.');
    if (parts.length !== 2 || check(parts[0]) !== parts[1]) return { error: 'check' };
    var o; try { o = JSON.parse(unb64(parts[0])); } catch (e) { return { error: 'format' }; }
    if (!o || !Array.isArray(o.n) || !Array.isArray(o.w)) return { error: 'format' };
    return { mission: typeof o.m === 'string' ? o.m.slice(0, 12) : '' };
  }

  function decode(code, mission, board) {
    code = String(code || '').replace(/\s+/g, '');
    if (code.length > MAX_LEN || code.indexOf(PREFIX) !== 0) return { error: 'format' };
    var parts = code.slice(PREFIX.length).split('.');
    if (parts.length !== 2 || check(parts[0]) !== parts[1]) return { error: 'check' };
    var o; try { o = JSON.parse(unb64(parts[0])); } catch (e) { return { error: 'format' }; }
    if (!o || !Array.isArray(o.n) || !Array.isArray(o.w) || o.n.length > MAX_NODES || o.w.length > MAX_WIRES) return { error: 'format' };
    if ((o.m || '') !== (mission || '')) return { error: 'mission', mission: o.m || '' };
    var ids = {}, nodes = [], wires = [], seq = 0, i;
    for (i = 0; i < o.n.length; i++) {
      var r = o.n[i];
      if (!Array.isArray(r) || typeof r[0] !== 'string' || typeof r[1] !== 'string' || !/^[A-Za-z0-9_]{1,12}$/.test(r[0]) || ids[r[0]]) return { error: 'format' };
      var type = r[1]; if (!Logic.GATES[type] && !Logic.IO[type]) return { error: 'type', type: type.slice(0, 12) };
      var n = { id: r[0], type: type, x: +r[2] || 0, y: +r[3] || 0 };
      if (typeof r[4] === 'string' && r[4]) n.name = r[4].slice(0, 12);
      if (r[5] === 1 || (r[4] === '' && r[5] === 1)) { n.locked = true; }
      if (type === 'IN' || type === 'CLK') n.value = 0;
      ids[n.id] = n; nodes.push(n);
      var num = parseInt(n.id.replace(/\D/g, ''), 10); if (num > seq) seq = num;
    }
    for (i = 0; i < o.w.length; i++) {
      var q = o.w[i];
      if (!Array.isArray(q) || !ids[q[0]] || !ids[q[1]] || !(q[2] >= 0 && q[2] < Logic.pinsOf(ids[q[1]]))) return { error: 'format' };
      var w = { id: 'w' + (++seq), from: q[0], to: q[1], pin: q[2] | 0 }; if (q[3]) w.fp = q[3] | 0; wires.push(w);
    }
    var c = { nodes: nodes, wires: wires, seq: seq + 1 };
    if (board) { // the locked parts must be the receiver's own
      var mine = board.nodes.filter(function (x) { return x.locked; }), theirs = nodes.filter(function (x) { return x.locked; });
      var same = mine.length === theirs.length && mine.every(function (x) { return theirs.some(function (y) { return y.id === x.id && y.type === x.type && (y.name || '') === (x.name || ''); }); });
      if (!same) return { error: 'board' };
    }
    return { ok: true, circuit: c, mission: o.m || '' };
  }
  return { encode: encode, decode: decode, peek: peek, PREFIX: PREFIX, b64: b64, unb64: unb64, check: check };
});
