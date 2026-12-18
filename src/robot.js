/*
 * robot.js — a line-following robot driven by YOUR AVR or ARM program. No DOM.
 * The microcontroller runs at a scaled-down 100 kHz (1000 cycles = one 10 ms physics tick) so you can watch it think.
 * Sensors (read PINB on AVR / SWI 2 on ARM): bit0 = left, bit1 = centre, bit2 = right (1 = black line under the sensor).
 * Motors (write PORTB on AVR / SWI 1 on ARM): bit0 = left forward, bit1 = right forward, bit2 = left reverse, bit3 = right reverse.
 */
(function (root, factory) {
  var isNode = typeof module === 'object' && module.exports;
  var api = factory(isNode ? require('./avr.js') : root.Avr, isNode ? require('./arm.js') : root.Arm, isNode ? require('./cc.js') : root.Cc, isNode ? require('./py.js') : root.Py, isNode ? require('./robothl.js') : root.RobotHL);
  if (isNode) module.exports = api; else root.Robot = api;
})(typeof self !== 'undefined' ? self : this, function (AVR, ARM, CC, PY, HL) {
  'use strict';
  var CPT = 1000, SPEED = 1.0, WIDTH = 100, SENS_FWD = 50, SENS_LAT = 35, LINE_HALF = 11, LOST_DIST = 150, ZONE = 120;
  function L2(en, fa) { return { en: en, fa: fa }; }

  // ---- tracks ----
  function seg(path, x0, x1) { return path; }
  function straight(x0, y0, x1, y1) { return [[x0, y0], [x1, y1]]; }
  function barAt(x, y, th) { return { cx: x, cy: y, th: th, len: 50, wid: 140 }; }
  function build(id, variant) {
    var paths, start, end, endTh = 0, i, pts, extra = [];
    if (id === 'R1') { paths = [[[0, 0], [600, 0], [900, 150], [1500, 150]]]; start = { x: 0, y: 0, th: 0 }; end = [1500, 150]; }
    else if (id === 'R2') { paths = [[[0, 0], [400, 0], [400, 300], [800, 300], [800, 0], [1200, 0]]]; start = { x: 0, y: 0, th: 0 }; end = [1200, 0]; }
    else if (id === 'R3') { pts = []; for (i = 0; i <= 1500; i += 25) pts.push([i, Math.round(70 * Math.sin(i / 140) * 10) / 10]); paths = [pts]; start = { x: 0, y: 0, th: Math.atan(0.5) }; end = pts[pts.length - 1]; endTh = Math.atan2(pts[pts.length - 1][1] - pts[pts.length - 2][1], 25); }
    else if (id === 'R4') { paths = [[[0, 0], [300, 0]], [[380, 0], [600, 0]], [[680, 0], [900, 0]], [[980, 0], [1400, 0]]]; start = { x: 0, y: 0, th: 0 }; end = [1400, 0]; }
    else if (id === 'R6') { paths = [[[0, 0], [600, 0], [900, 150], [1500, 150]]]; start = { x: 0, y: 0, th: 0 }; end = [1500, 150]; }
    else if (id === 'R7') { pts = []; for (i = 0; i <= 2400; i += 25) pts.push([i, Math.round(90 * Math.sin(i / 143) * 10) / 10]); paths = [pts]; start = { x: 0, y: 0, th: Math.atan(90 / 143) }; end = pts[pts.length - 1]; endTh = Math.atan2(pts[pts.length - 1][1] - pts[pts.length - 2][1], 25); }
    else if (id === 'R7b') { pts = []; for (i = 0; i <= 2700; i += 25) pts.push([i, Math.round(80 * Math.sin(i / 170) * 10) / 10]); paths = [pts]; start = { x: 0, y: 0, th: Math.atan(80 / 170) }; end = pts[pts.length - 1]; endTh = Math.atan2(pts[pts.length - 1][1] - pts[pts.length - 2][1], 25); }
    else if (id === 'R8') { paths = [[[0, 0], [1700, 0]]]; start = { x: 0, y: 0, th: 0 }; end = [1700, 0]; extra = [barAt(500, 0, 0), barAt(1100, 0, 0)]; }
    else if (id === 'R9') { paths = [[[0, 0], [2200, 0]]]; start = { x: 0, y: 0, th: 0 }; end = [2200, 0]; extra = [barAt(600, 0, 0), barAt(1300, 0, 0)]; }
    else if (id === 'R1b') { paths = [[[0, 0], [400, 0], [700, 200], [1000, 200], [1300, 0], [1700, 0]]]; start = { x: 0, y: 0, th: 0 }; end = [1700, 0]; }
    else if (id === 'R2b') { paths = [[[0, 0], [400, 0], [400, 250], [800, 250], [800, 500], [1200, 500]]]; start = { x: 0, y: 0, th: 0 }; end = [1200, 500]; }
    else if (id === 'R4b') { paths = [[[0, 0], [250, 0]], [[400, 0], [650, 0]], [[800, 0], [1050, 0]], [[1200, 0], [1500, 0]]]; start = { x: 0, y: 0, th: 0 }; end = [1500, 0]; }
    else if (id === 'R5b') { pts = [[0, 0], [600, 0]]; for (i = 1; i <= 24; i++) { var an = -Math.PI / 2 + Math.PI * i / 24; pts.push([Math.round(600 + 150 * Math.cos(an)), Math.round(150 + 150 * Math.sin(an))]); } pts.push([0, 300]); paths = [pts]; start = { x: 0, y: 0, th: 0 }; end = [0, 300]; endTh = Math.PI; }
    else { paths = [[[0, 0], [200, 0]], [[280, 0], [500, 0], [500, 250], [900, 250], [900, 100], [1300, 100], [1300, -200], [1700, -200]]]; start = { x: 0, y: 0, th: 0 }; end = [1700, -200]; endTh = 0; }
    var tr = { id: id, paths: paths, start: start, end: end, bars: extra.concat([barAt(end[0], end[1], endTh)]) };
    if (id === 'R6' || id === 'R7' || id === 'R7b' || id === 'R9') tr.pwm = true; if (id === 'R6') tr.vmax = 0.56; if (id === 'R7') tr.wmax = 0.006; if (id === 'R7b') tr.wmax = 0.004;
    // R9: a speed limit between the first and the second bar (from the moment the sensors reach one until they reach the other: 50 mm ahead of the robot, half a bar = 25 mm)
    if (id === 'R9') tr.vzones = [{ x0: extra[0].cx - 70, x1: extra[1].cx - 80, vmax: 0.45 }];
    if (variant === 'mirror') {
      tr.paths = paths.map(function (p) { return p.map(function (q) { return [q[0], -q[1]]; }); }); tr.start = { x: start.x, y: -start.y, th: -start.th };
      tr.end = [end[0], -end[1]]; tr.bars = tr.bars.map(function (b) { return barAt(b.cx, -b.cy, -b.th); }); tr.mirror = true;
    }
    return tr;
  }
  function distSeg(px, py, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? ((px - a[0]) * dx + (py - a[1]) * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    var qx = a[0] + t * dx - px, qy = a[1] + t * dy - py; return Math.sqrt(qx * qx + qy * qy);
  }
  function distLine(tr, px, py) { var best = 1e9; for (var i = 0; i < tr.paths.length; i++) { var p = tr.paths[i]; for (var j = 0; j + 1 < p.length; j++) { var d = distSeg(px, py, p[j], p[j + 1]); if (d < best) best = d; } } return best; }
  function inBar(b, px, py) { var c = Math.cos(b.th), s = Math.sin(b.th), dx = px - b.cx, dy = py - b.cy, u = dx * c + dy * s, v = -dx * s + dy * c; return Math.abs(u) <= b.len / 2 && Math.abs(v) <= b.wid / 2; }
  function onLine(tr, px, py) { if (distLine(tr, px, py) <= LINE_HALF) return 1; for (var i = 0; i < tr.bars.length; i++) if (inBar(tr.bars[i], px, py)) return 1; return 0; }

  // ---- simulation ----
  function Sim(kind, asm, track, limit) {
    var self = this; this.kind = kind; this.track = track; this.limit = limit || 5000; this.asm = asm;
    var init = { pins: function () { return self.sens; }, onOut: function (v) { self.flush(); self.cmd = v & 15; }, noLog: true };
    this.m = kind === 'avr' ? new AVR.Machine(asm.flash, init) : new ARM.Machine(asm.bytes, init);
    this.x = track.start.x; this.y = track.start.y; this.th = track.start.th; this.cmd = 0; this.maxDev = 0; this.acc = [0, 0, 0, 0]; this.lastCyc = 0; this.duty = [0, 0, 0, 0]; this.ticks = 0; this.status = 'run'; this.msg = ''; this.still = 0; this.trail = [[this.x, this.y]]; this.sens = 0; this.readSens();
  }
  Sim.prototype.sensorPoint = function (lat) { var c = Math.cos(this.th), s = Math.sin(this.th); return [this.x + SENS_FWD * c - lat * s, this.y + SENS_FWD * s + lat * c]; };
  Sim.prototype.readSens = function () {
    var a = this.sensorPoint(SENS_LAT), b = this.sensorPoint(0), c = this.sensorPoint(-SENS_LAT), tr = this.track;
    this.sens = onLine(tr, a[0], a[1]) | (onLine(tr, b[0], b[1]) << 1) | (onLine(tr, c[0], c[1]) << 2);
  };
  // PWM: the motor bits are averaged over the cycles of each 10 ms tick, so a program that toggles a
  // motor bit quickly (software PWM) runs that wheel at the fraction of time it was on.
  Sim.prototype.flush = function () {
    var now = this.m.cycles, dt = now - this.lastCyc, b; if (dt > 0) for (b = 0; b < 4; b++) if (this.cmd >> b & 1) this.acc[b] += dt; this.lastCyc = now;
  };
  Sim.prototype.tick = function () {
    if (this.status !== 'run') return this.status;
    var t0 = this.m.cycles; this.readSens(); this.m.run(CPT);
    if (this.m.error) { this.status = 'crash'; this.msg = this.m.error; return this.status; }
    this.flush(); var el = Math.max(1, this.m.cycles - t0), d = this.duty, b, idle = true;
    if (this.track.pwm) for (b = 0; b < 4; b++) { d[b] = Math.min(1, this.acc[b] / el); if (this.acc[b] > 0) idle = false; this.acc[b] = 0; }
    else { for (b = 0; b < 4; b++) { d[b] = this.cmd >> b & 1; this.acc[b] = 0; } idle = this.cmd === 0; }   // classic missions: the last value written counts
    var vl = d[0] - d[2], vr = d[1] - d[3], v = (vl + vr) / 2 * SPEED, w = (vr - vl) * SPEED / WIDTH;
    var vlim = this.track.vmax || 0, zs = this.track.vzones, zi;
    if (zs) for (zi = 0; zi < zs.length; zi++) if (this.x >= zs[zi].x0 && this.x < zs[zi].x1) vlim = zs[zi].vmax;
    if (vlim && !this.m.halted && Math.abs(v) > vlim) { this.status = 'speeding'; this.msg = 'over the speed limit (' + Math.abs(v).toFixed(2) + ' mm/tick, limit ' + vlim + ')'; return this.status; }
    if (this.track.wmax && !this.m.halted && Math.abs(w) > this.track.wmax) { this.status = 'jerky'; this.msg = 'turned too sharply: the cup spilled (' + Math.abs(w).toFixed(4) + ' rad/tick)'; return this.status; }
    this.x += v * Math.cos(this.th); this.y += v * Math.sin(this.th); this.th += w; this.ticks++;
    if (this.ticks % 4 === 0) this.trail.push([this.x, this.y]);
    var dEnd = Math.hypot(this.x - this.track.end[0], this.y - this.track.end[1]);
    if (dEnd < ZONE && idle) { if (++this.still >= 20) { this.status = 'finish'; return this.status; } } else this.still = 0;
    var dl = distLine(this.track, this.x, this.y); if (dl > this.maxDev) this.maxDev = dl;
    if (dl > (this.track.lane || LOST_DIST) && !this.barNear()) { this.status = 'lost'; this.msg = dEnd < 400 && this.ticks > 100 ? 'overshot the finish bar' : 'left the track'; return this.status; }
    if (this.ticks >= this.limit) { this.status = 'timeout'; this.msg = this.cmd === 0 ? 'stopped before the finish' : 'too slow / never finished'; }
    return this.status;
  };
  Sim.prototype.barNear = function () { return false; };
  Sim.prototype.snapshot = function () { return { m: this.m.snapshot(), x: this.x, y: this.y, th: this.th, cmd: this.cmd, md: this.maxDev, acc: this.acc.slice(), lc: this.lastCyc, duty: this.duty.slice(), ticks: this.ticks, status: this.status, msg: this.msg, still: this.still, tl: this.trail.length, sens: this.sens }; };
  Sim.prototype.restore = function (s) { this.m.restore(s.m); this.x = s.x; this.y = s.y; this.th = s.th; this.cmd = s.cmd; this.maxDev = s.md; this.acc = s.acc.slice(); this.lastCyc = s.lc; this.duty = s.duty.slice(); this.ticks = s.ticks; this.status = s.status; this.msg = s.msg; this.still = s.still; this.trail.length = s.tl; this.sens = s.sens; };
  function compile(kind, src) { return kind === 'avr' ? AVR.assemble(src) : ARM.assemble(src); }
  // v2.54: the robot can also be programmed in the C or Python subsets (sensors = PINB / read(), motors = PORTB / write(m)).
  // toAsm turns such a program into assembly for the chip; errors come back as {line, en, fa}, never thrown.
  function toAsm(kind, lang, src) {
    if (!lang || lang === 'asm') return { ok: true, asm: src };
    var M = lang === 'py' ? PY : CC, r;
    if (!M) return { ok: false, errors: [{ line: 0, en: 'compiler not available', fa: 'کامپایلر در دسترس نیست' }] };
    try { r = M.compile(String(src), kind); } catch (e) { return { ok: false, errors: [{ line: 0, en: 'compiler error', fa: 'خطای کامپایلر' }] }; }
    if (!r.ok) return { ok: false, errors: r.errors.map(function (e) { return { line: e.line, en: M.describe(e, 'en'), fa: M.describe(e, 'fa') }; }) };
    return { ok: true, asm: r.asm };
  }
  var REF_HL = HL ? { c: HL.c._, py: HL.py._ } : {};   // the plain follower; HL.exampleFor(lang, id) has the track-specific examples


  var REF = {
    avr: '  clr r21            ; r21 = last non-zero sensor reading\nloop:\n  in r16, PINB       ; bit0 left, bit1 centre, bit2 right\n  cpi r16, 7\n  breq stop          ; all three black = finish bar\n  cpi r16, 0\n  brne seen\n  ldi r17, 3         ; line lost: straight (a gap in a dashed line)...\n  cpi r21, 1\n  breq pl\n  cpi r21, 3\n  breq pl\n  cpi r21, 4\n  breq pr\n  cpi r21, 6\n  breq pr\n  rjmp go\npl:\n  ldi r17, 6         ; ...unless it was last seen on the left: pivot left on the spot\n  rjmp go\npr:\n  ldi r17, 9         ; ...or on the right: pivot right\n  rjmp go\nseen:\n  mov r21, r16       ; remember what we saw\n  ldi r17, 3         ; centre only (or 101): straight\n  cpi r16, 1\n  brne n1\n  ldi r17, 2         ; line on the left: only the right motor\nn1:\n  cpi r16, 4\n  brne n2\n  ldi r17, 1         ; line on the right: only the left motor\nn2:\n  cpi r16, 3\n  brne n3\n  ldi r17, 2\nn3:\n  cpi r16, 6\n  brne go\n  ldi r17, 1\ngo:\n  out PORTB, r17     ; motors\n  rjmp loop\nstop:\n  clr r17\n  out PORTB, r17\n  sleep\n',
    arm: '  mov r4, #0          @ last non-zero reading\nloop:\n  swi 2               @ r0 = sensors\n  cmp r0, #7\n  beq stop            @ finish bar\n  cmp r0, #0\n  bne seen\n  mov r1, #3          @ line lost: straight (dashed gap)...\n  cmp r4, #1\n  moveq r1, #6        @ ...unless last seen on the left: pivot left\n  cmp r4, #3\n  moveq r1, #6\n  cmp r4, #4\n  moveq r1, #9        @ ...or on the right: pivot right\n  cmp r4, #6\n  moveq r1, #9\n  b go\nseen:\n  mov r4, r0          @ remember\n  mov r1, #3\n  cmp r0, #1\n  moveq r1, #2        @ line on the left: only the right motor\n  cmp r0, #3\n  moveq r1, #2\n  cmp r0, #4\n  moveq r1, #1        @ line on the right: only the left motor\n  cmp r0, #6\n  moveq r1, #1\ngo:\n  mov r0, r1\n  swi 1               @ motors\n  b loop\nstop:\n  mov r0, #0\n  swi 1\n  swi 0\n'
  };

  // PWM missions (R6, R7): the motor bits are averaged over each 10 ms tick, so toggling them quickly sets the wheel speed.
  var REF_PWM = {
    avr: { R6: '  clr r21\n  clr r19\nloop:\n  in r16, PINB\n  cpi r16, 7\n  breq stop\n  cpi r16, 0\n  brne seen\n  ldi r17, 3\n  cpi r21, 1\n  breq pl\n  cpi r21, 3\n  breq pl\n  cpi r21, 4\n  breq pr\n  cpi r21, 6\n  breq pr\n  rjmp go\npl:\n  ldi r17, 6\n  rjmp go\npr:\n  ldi r17, 9\n  rjmp go\nseen:\n  mov r21, r16\n  ldi r17, 3\n  cpi r16, 1\n  brne n1\n  ldi r17, 2\nn1:\n  cpi r16, 4\n  brne n2\n  ldi r17, 1\nn2:\n  cpi r16, 3\n  brne n3\n  ldi r17, 2\nn3:\n  cpi r16, 6\n  brne go\n  ldi r17, 1\ngo:\n  inc r19\n  sbrs r19, 0        ; PWM gate: motors on every other pass (duty 50%)\n  clr r17\n  out PORTB, r17\n  rjmp loop\nstop:\n  clr r17\n  out PORTB, r17\n  break\n', R7: '  clr r18            ; s = filtered error (signed)\n  clr r19            ; pwm counter 0..7\n  ldi r20, 8\n  ldi r21, 8\nloop:\n  in r16, PINB       ; bit0 left, bit1 centre, bit2 right\n  cpi r16, 7\n  breq stop\n  tst r19\n  brne pwm           ; update the controller once per PWM period\n  clr r17            ; e = right - left\n  sbrc r16, 2\n  inc r17\n  sbrc r16, 0\n  dec r17\n  cpi r16, 0\n  breq keep          ; line lost: keep the old filter value\n  mov r23, r18       ; s = s - s/4 + 8e\n  asr r23\n  asr r23\n  sub r18, r23\n  lsl r17\n  lsl r17\n  lsl r17\n  add r18, r17\nkeep:\n  mov r23, r18       ; t = s / 4 (about 0..8 at full error)\n  asr r23\n  asr r23\n  ldi r20, 8\n  ldi r21, 8\n  tst r23\n  brpl right\n  neg r23            ; line on the left: slow the left wheel\n  cpi r23, 5\n  brlo lo\n  ldi r23, 4\nlo:\n  sub r20, r23\n  rjmp pwm\nright:\n  cpi r23, 5\n  brlo ro\n  ldi r23, 4\nro:\n  sub r21, r23\npwm:\n  clr r22\n  cp r19, r20\n  brsh nl\n  ori r22, 1\nnl:\n  cp r19, r21\n  brsh nr\n  ori r22, 2\nnr:\n  out PORTB, r22\n  inc r19\n  andi r19, 7\n  rjmp loop\nstop:\n  clr r22\n  out PORTB, r22\n  break\n' },
    arm: { R6: '  mov r5, #0\n  mov r4, #0          @ last non-zero reading\nloop:\n  swi 2               @ r0 = sensors\n  cmp r0, #7\n  beq stop            @ finish bar\n  cmp r0, #0\n  bne seen\n  mov r1, #3          @ line lost: straight (dashed gap)...\n  cmp r4, #1\n  moveq r1, #6        @ ...unless last seen on the left: pivot left\n  cmp r4, #3\n  moveq r1, #6\n  cmp r4, #4\n  moveq r1, #9        @ ...or on the right: pivot right\n  cmp r4, #6\n  moveq r1, #9\n  b go\nseen:\n  mov r4, r0          @ remember\n  mov r1, #3\n  cmp r0, #1\n  moveq r1, #2        @ line on the left: only the right motor\n  cmp r0, #3\n  moveq r1, #2\n  cmp r0, #4\n  moveq r1, #1        @ line on the right: only the left motor\n  cmp r0, #6\n  moveq r1, #1\ngo:\n  add r5, r5, #1\n  tst r5, #1          @ PWM gate: motors on every other pass (duty 50%)\n  moveq r1, #0\n  mov r0, r1\n  swi 1               @ motors\n  b loop\nstop:\n  mov r0, #0\n  swi 1\n  swi 0\n', R7: '  mov r4, #0          @ s = filtered error (signed)\n  mov r5, #0          @ PWM counter 0..7\n  mov r6, #8          @ left duty\n  mov r7, #8          @ right duty\nloop:\n  swi 2               @ r0 = sensors (bit0 left, bit1 centre, bit2 right)\n  cmp r0, #7\n  beq stop\n  cmp r5, #0\n  bne pwm             @ the controller runs once per PWM period\n  mov r1, #0          @ e = right - left\n  tst r0, #4\n  addne r1, r1, #1\n  tst r0, #1\n  subne r1, r1, #1\n  cmp r0, #0\n  beq keep            @ line lost: keep the old filter value\n  sub r4, r4, r4, asr #2   @ s = s - s/4 + 8e\n  add r4, r4, r1, lsl #3\nkeep:\n  mov r2, r4, asr #2  @ t = s / 4\n  mov r6, #8\n  mov r7, #8\n  cmp r2, #0\n  bge right\n  rsb r2, r2, #0      @ line on the left: slow the left wheel\n  cmp r2, #4\n  movgt r2, #4\n  sub r6, r6, r2\n  b pwm\nright:\n  cmp r2, #4\n  movgt r2, #4\n  sub r7, r7, r2\npwm:\n  mov r0, #0\n  cmp r5, r6\n  orrlt r0, r0, #1\n  cmp r5, r7\n  orrlt r0, r0, #2\n  swi 1               @ motors\n  add r5, r5, #1\n  and r5, r5, #7\n  b loop\nstop:\n  mov r0, #0\n  swi 1\n  swi 0\n' }
  };
  // R7b, R8 and R9 have no hand-written assembly reference: their reference is the C example, compiled for the chip (it sets the par)
  var HL_REF_TASKS = { R7b: 1, R8: 1, R9: 1 };
  function refSrc(kind, id) { if (REF_PWM[kind][id]) return REF_PWM[kind][id]; if (HL_REF_TASKS[id] && HL) { var r = toAsm(kind, 'c', HL.c[id]); if (r.ok) return r.asm; } return REF[kind]; }

  var TASKS = [
    { id: 'R1', title: L2('Straight and a bend', 'مسیر مستقیم و یک خم'), brief: L2('Follow the black line to the finish bar (all three sensors black) and stop there with the motors off.', 'خط سیاه را تا نوار پایان (هر سه سنسور سیاه) دنبال کن و آن‌جا با موتور خاموش بایست.') },
    { id: 'R1b', optional: true, after: 'R1', title: L2('S-bend', 'خم S'), brief: L2('Two opposite bends in a row: the line leaves to one side, swings back across and carries on straight. Follow it to the finish bar.', 'دو خم پشت‌سرهم در جهت مخالف: خط به یک طرف می‌رود، به طرف دیگر برمی‌گردد و بعد مستقیم ادامه می‌دهد. آن را تا نوار پایان دنبال کن.') },
    { id: 'R2', title: L2('Right angles', 'زاویه‌های قائمه'), brief: L2('Four sharp 90° corners. One wheel stopped makes the robot pivot; think about what the sensors see at a corner.', 'چهار گوشهٔ تند ۹۰ درجه. با توقف یک چرخ ربات می‌چرخد؛ فکر کن در گوشه سنسورها چه می‌بینند.') },
    { id: 'R2b', optional: true, after: 'R2', title: L2('Staircase', 'پلکان'), brief: L2('Three steps with alternating 90° corners, each leg short. The robot must pivot at every corner and find the line again before the next one.', 'سه پله با گوشه‌های ۹۰ درجهٔ یکی‌درمیان و ضلع‌های کوتاه. ربات باید در هر گوشه بچرخد و پیش از گوشهٔ بعد دوباره خط را پیدا کند.') },
    { id: 'R3', title: L2('Wavy line', 'خط موجی'), brief: L2('A sine-shaped line. A slow, hesitant program drifts off; react fast and smoothly.', 'خطی به شکل موج سینوسی. برنامهٔ کند و مردد از خط خارج می‌شود؛ سریع و نرم واکنش نشان بده.') },
    { id: 'R4', title: L2('Dashed line', 'خط‌چین'), brief: L2('The line has 80 mm gaps: all sensors read white. Do not panic: remember what you were doing (a variable!) and keep going straight.', 'خط شکاف‌های ۸۰ میلی‌متری دارد: هر سه سنسور سفید می‌خوانند. هول نشو: یادت بماند چه می‌کردی (یک متغیر!) و مستقیم ادامه بده.') },
    { id: 'R4b', optional: true, after: 'R4', title: L2('Long gaps', 'شکاف‌های بلند'), brief: L2('Longer dashes and 150 mm gaps. For that distance all three sensors read white, so remember what you were doing and keep a straight course until the line returns.', 'خط‌چین بلندتر با شکاف‌های ۱۵۰ میلی‌متری. در این فاصله هر سه سنسور سفید می‌خوانند؛ پس به یاد بیاور چه می‌کردی و تا بازگشت خط مستقیم برو.') },
    { id: 'R5', title: L2('Full circuit', 'مدار کامل'), brief: L2('Gaps, left and right corners and a long run to the finish bar. Your program must be robust.', 'شکاف، گوشهٔ چپ و راست و مسیر بلند تا نوار پایان. برنامهٔ تو باید مقاوم باشد.') },
    { id: 'R5b', optional: true, after: 'R5', title: L2('Hairpin', 'سنجاقی'), brief: L2('The line runs out, turns a half circle of radius 150 mm and comes back parallel to where it started. The finish bar is on the way home, so the robot ends facing the start.', 'خط بیرون می‌رود، نیم‌دایره‌ای به شعاع ۱۵۰ میلی‌متر می‌چرخد و موازی مسیر رفت برمی‌گردد. نوار پایان سر راه برگشت است و ربات رو به شروع می‌ایستد.') },
    { id: 'R8', optional: true, after: 'R5', title: L2('Count the bars', 'شمردن نوارها'), brief: L2('Black bars cross the line: two in the middle of the run and one at the finish, which is the THIRD bar. A program that stops at the first bar never arrives. Count each bar once (a bar starts when the sensors read 7 and the reading before was not 7) and stop only at the third. Written for C and Python (a counter and a "was it a bar a moment ago?" flag), but assembly works too. Stars: finish, hidden mirrored track, and be within 1.3x the reference time.', 'نوارهای سیاه خط را قطع می‌کنند: دو تا وسط مسیر و یکی در پایان که نوار «سوم» است. برنامه‌ای که پای اولین نوار می‌ایستد هرگز نمی‌رسد. هر نوار را یک‌بار بشمار (نوار وقتی شروع می‌شود که سنسورها ۷ بخوانند و خواندن قبلی ۷ نبوده باشد) و فقط پای سومی بایست. برای C و پایتون نوشته شده (یک شمارنده و یک پرچم «لحظهٔ پیش نوار بود؟»)، ولی با اسمبلی هم می‌شود. ستاره‌ها: تمام‌کردن، مسیر قرینهٔ پنهان، و حداکثر ۱٫۳ برابر زمان مرجع.') },
    { id: 'R6', title: L2('PWM 1: speed limit', 'PWM ۱: محدودیت سرعت'), pwm: true, brief: L2('A school zone: the whole run has a speed limit of 0.56 mm per tick. Until now a motor bit was either on or off; here the simulator averages each bit over the 10 ms step, so switching it on and off fast (software PWM) sets the wheel speed to the fraction of time it was on. Follow the line to the finish bar without ever going faster than the limit. Stars: finish, hidden mirrored track, and be as fast as the reference (which runs at ~50 % duty), give or take 2 % (the PWM phase moves the time by a tick or two).', 'ناحیهٔ مدرسه: کل مسیر محدودیت سرعت ۰٫۵۶ میلی‌متر در هر گام دارد. تا حالا بیت موتور فقط روشن یا خاموش بود؛ این‌جا شبیه‌ساز هر بیت را روی گام ۱۰ میلی‌ثانیه‌ای میانگین می‌گیرد، پس با روشن و خاموش‌کردن سریع (PWM نرم‌افزاری) سرعت چرخ برابر کسری از زمان می‌شود که روشن بوده. خط را تا نوار پایان دنبال کن بدون این‌که هرگز از حد مجاز تندتر بروی. ستاره‌ها: تمام‌کردن، مسیر قرینهٔ پنهان، و حداقل به سرعت مرجع (که با حدود ۵۰ درصد روشنی می‌رود) با ۲ درصد تسامح (فاز PWM زمان را یکی دو گام جابه‌جا می‌کند).') },
    { id: 'R7', title: L2('PWM 2: the cup', 'PWM ۲: فنجان'), pwm: true, brief: L2('The robot carries a full cup along a long wavy line: any turn sharper than 0.006 rad per tick (a pivot on one wheel) spills it. Slow only the inner wheel a little, with PWM, and keep steering smoothly. The old on/off follower fails after 147 ticks. Stars: finish, hidden mirrored track, and be within 1.3x the reference time.', 'ربات یک فنجان پر را روی یک خط موجی بلند می‌برد: هر چرخشی تندتر از ۰٫۰۰۶ رادیان در هر گام (چرخیدن روی یک چرخ) آن را می‌ریزد. فقط چرخ داخلی را با PWM کمی کند کن و نرم هدایت کن. برنامهٔ روشن/خاموش قدیمی بعد از ۱۴۷ گام رد می‌شود. ستاره‌ها: تمام‌کردن، مسیر قرینهٔ پنهان، و حداکثر ۱٫۳ برابر زمان مرجع.') },
    { id: 'R7b', optional: true, after: 'R7', title: L2('PWM 3: the gentle cup', 'PWM ۳: فنجان ملایم'), pwm: true, brief: L2('A longer, gentler wave, but a stricter cup: no turn may be sharper than 0.004 rad per tick, so a pivot or one big correction spills it. Write a proportional controller: keep a steering variable (how far off the line you have been), and slow the inner wheel by an amount that grows with it. A PWM period of 16 steps gives you fine enough wheel speeds; move the variable one step per period and let it relax when the centre sensor sees the line. Too little steering and you lose the line, too much and the cup spills: the useful range is narrow. Stars: finish, hidden mirrored track, and be within 1.3x the reference time.', 'موجی بلندتر و ملایم‌تر، ولی فنجانی سخت‌گیرتر: هیچ چرخشی تندتر از ۰٫۰۰۴ رادیان در هر گام نباشد؛ پس چرخیدن روی یک چرخ یا یک اصلاح بزرگ آن را می‌ریزد. یک کنترل‌کنندهٔ تناسبی بنویس: یک متغیر فرمان نگه دار (چقدر از خط دور بوده‌ای) و چرخ داخلی را به اندازه‌ای کند کن که با آن بزرگ شود. دورهٔ PWM با ۱۶ گام سرعت‌های ریزتری می‌دهد؛ متغیر را در هر دوره یک گام عوض کن و وقتی حسگر وسط خط را دید دوباره به وسط برگردان. فرمان کم باشد خط را گم می‌کنی و زیاد باشد فنجان می‌ریزد: بازهٔ مفید باریک است. ستاره‌ها: تمام‌کردن، مسیر قرینهٔ پنهان، و حداکثر ۱٫۳ برابر زمان مرجع.') },
    { id: 'R9', optional: true, after: 'R7', title: L2('The school zone', 'ناحیهٔ مدرسه'), pwm: true, brief: L2('Bar 1 starts a school zone with a speed limit of 0.45 mm per tick, bar 2 ends it, bar 3 is the finish. The limit applies from the moment the sensors reach bar 1 until they reach bar 2; outside the zone there is none. Too fast inside and you are disqualified; slow everywhere and you are too late for the time star. Count the bars and change the wheel duty (software PWM) as you cross them. Written for C and Python, assembly works too. Stars: finish without speeding, hidden mirrored track, and be within 1.3x the reference time.', 'نوار ۱ ناحیهٔ مدرسه را با محدودیت سرعت ۰٫۴۵ میلی‌متر در هر گام شروع می‌کند، نوار ۲ آن را تمام می‌کند و نوار ۳ پایان است. محدودیت از لحظه‌ای که سنسورها به نوار ۱ می‌رسند تا لحظه‌ای که به نوار ۲ می‌رسند برقرار است؛ بیرون از ناحیه محدودیتی نیست. داخل ناحیه تندتر بروی رد می‌شوی؛ همه‌جا آهسته بروی برای ستارهٔ زمان دیر است. نوارها را بشمار و هنگام عبور از آن‌ها دیوتی چرخ‌ها را (PWM نرم‌افزاری) عوض کن. برای C و پایتون نوشته شده، با اسمبلی هم می‌شود. ستاره‌ها: تمام‌کردن بدون تخطی از سرعت، مسیر قرینهٔ پنهان، و حداکثر ۱٫۳ برابر زمان مرجع.') }
  ];
  TASKS.forEach(function (t) { t.limitBase = 5000; });

  function runTrack(kind, src, id, variant, limit) {
    var a = compile(kind, src); if (!a.ok) return { stage: 'asm', errors: a.errors };
    var s = new Sim(kind, a, build(id, variant), limit); while (s.status === 'run') s.tick();
    return { stage: 'run', status: s.status, ticks: s.ticks, msg: s.msg, bytes: kind === 'avr' ? a.size * 2 : a.size, sim: s };
  }
  var _ref = {};
  function refTicks(kind, id) { var k = kind + id; if (!_ref[k]) { var r = runTrack(kind, refSrc(kind, id), id, null, 9000); _ref[k] = { ticks: r.ticks, ok: r.status === 'finish', bytes: r.bytes }; } return _ref[k]; }
  function judge(kind, task, src, lang) {
    var tr = toAsm(kind, lang, src); if (!tr.ok) return { stage: 'asm', errors: tr.errors, ok: false }; src = tr.asm;
    var ref = refTicks(kind, task.id), limit = Math.max(1500, Math.round(ref.ticks * 2 + 200)), res = { kind: kind, stage: 'run', tests: [], par: ref };
    var variants = [null, 'mirror'];
    for (var i = 0; i < variants.length; i++) {
      var r = runTrack(kind, src, task.id, variants[i], limit); if (r.stage !== 'run') return { stage: r.stage, errors: r.errors, ok: false };
      res.tests.push({ n: i + 1, name: variants[i] ? L2('Hidden: mirrored track', 'پنهان: مسیر قرینه') : L2('Visible track', 'مسیر دیده‌شده'), status: r.status, ticks: r.ticks, msg: r.msg }); res.bytes = r.bytes;
    }
    var ok = res.tests[0].status === 'finish', all = res.tests.every(function (x) { return x.status === 'finish'; });
    res.ok = ok; res.stars = [ok, all, ok && res.tests[0].ticks <= Math.ceil(ref.ticks * (task.id === 'R6' ? 1.02 : 1.3))]; return res;
  }
  return { TASKS: TASKS, REF: REF, REF_PWM: REF_PWM, refSrc: refSrc, build: build, Sim: Sim, compile: compile, toAsm: toAsm, REF_HL: REF_HL, exampleFor: function (lang, id) { return HL ? HL.exampleFor(lang, id) : ''; }, judge: judge, runTrack: runTrack, refTicks: refTicks, CPT: CPT, LINE_HALF: LINE_HALF, SENS_FWD: SENS_FWD, SENS_LAT: SENS_LAT, WIDTH: WIDTH };
});
