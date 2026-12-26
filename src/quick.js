/* quick.js — the rules of "Quick circuit" (no DOM): 60 seconds, read a small gate circuit, answer 0 or 1. */
(function (root) {
  'use strict';
  var F = {
    NOT: function (a) { return a ^ 1; }, AND: function (a, b) { return a & b; }, OR: function (a, b) { return a | b; },
    NAND: function (a, b) { return (a & b) ^ 1; }, NOR: function (a, b) { return (a | b) ^ 1; }, XOR: function (a, b) { return a ^ b; }, XNOR: function (a, b) { return a ^ b ^ 1; }
  };
  var TWO = ['AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'], EASY = ['AND', 'OR'];
  var TIME = 120000, PENALTY = 3000, STARS = [15, 45, 90], STEP = 4;
  function levelFor(streak) { return Math.min(4, 1 + Math.floor(streak / STEP)); }
  function pick(list, rnd) { return list[Math.floor(rnd() * list.length) % list.length]; }
  // A question: { inputs: [0|1...], gates: [{type, from: [ref...]}], answer }. A ref is 'i0' (input) or 'g0' (earlier gate);
  // the last gate is the output. Level 1 one gate, 2 adds a NOT or a harder gate, 3 two gates, 4 three gates.
  function question(level, rnd) {
    rnd = rnd || Math.random;
    var bit = function () { return rnd() < 0.5 ? 0 : 1; }, gates;
    if (level <= 1) gates = [{ type: pick(EASY, rnd), from: ['i0', 'i1'] }];
    else if (level === 2) gates = rnd() < 0.5 ? [{ type: pick(TWO, rnd), from: ['i0', 'i1'] }] : [{ type: 'NOT', from: ['i0'] }, { type: pick(EASY, rnd), from: ['g0', 'i1'] }];
    else if (level === 3) gates = [{ type: pick(TWO, rnd), from: ['i0', 'i1'] }, { type: pick(TWO, rnd), from: ['g0', 'i2'] }];
    else gates = [{ type: pick(TWO, rnd), from: ['i0', 'i1'] }, { type: pick(TWO, rnd), from: ['i2', 'i3'] }, { type: pick(TWO, rnd), from: ['g0', 'g1'] }];
    var n = level >= 4 ? 4 : level === 3 ? 3 : 2, inputs = [];
    for (var i = 0; i < n; i++) inputs.push(bit());
    return { level: level, inputs: inputs, gates: gates, answer: values(inputs, gates)[gates.length - 1] };
  }
  function values(inputs, gates) {
    var out = [];
    gates.forEach(function (g) {
      var a = g.from.map(function (r) { return r.charAt(0) === 'i' ? inputs[+r.slice(1)] : out[+r.slice(1)]; });
      out.push(F[g.type](a[0], a[1]));
    });
    return out;
  }
  // one run: start() -> state; answer(state, 0|1) scores it and deals the next question; tick(state, ms) runs the clock
  function start(rnd) { return { left: TIME, score: 0, streak: 0, right: 0, wrong: 0, over: false, last: null, q: question(1, rnd) }; }
  function tick(s, ms) { if (!s.over) { s.left = Math.max(0, s.left - ms); if (!s.left) s.over = true; } return s; }
  function answer(s, v, rnd) {
    if (s.over) return s;
    var ok = v === s.q.answer;
    s.last = { ok: ok, q: s.q };
    if (ok) { s.score += s.q.level; s.streak++; s.right++; } else { s.wrong++; s.streak = 0; tick(s, PENALTY); }
    if (!s.over) s.q = question(levelFor(s.streak), rnd);
    return s;
  }
  function stars(score) { return STARS.filter(function (x) { return score >= x; }).length; }
  var api = { question: question, values: values, start: start, tick: tick, answer: answer, stars: stars, levelFor: levelFor, TIME: TIME, PENALTY: PENALTY, STARS: STARS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Quick = api;
})(this);
