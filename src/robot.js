/*
 * robot.js — a line-following robot driven by YOUR AVR or ARM program. No DOM.
 * The microcontroller runs at a scaled-down 100 kHz (1000 cycles = one 10 ms physics tick) so you can watch it think.
 * Sensors (read PINB on AVR / SWI 2 on ARM): bit0 = left, bit1 = centre, bit2 = right (1 = black line under the sensor).
 * Motors (write PORTB on AVR / SWI 1 on ARM): bit0 = left forward, bit1 = right forward, bit2 = left reverse, bit3 = right reverse.
 */
(function (root, factory) {
  var isNode = typeof module === 'object' && module.exports;
  var api = factory(isNode ? require('./avr.js') : root.Avr, isNode ? require('./arm.js') : root.Arm, isNode ? require('./cc.js') : root.Cc, isNode ? require('./py.js') : root.Py, isNode ? require('./robothl.js') : root.RobotHL, isNode ? require('./robotapi.js') : root.RobotAPI);
  if (isNode) module.exports = api; else root.Robot = api;
})(typeof self !== 'undefined' ? self : this, function (AVR, ARM, CC, PY, HL, API) {
  'use strict';
  var CPT = 1000, SPEED = 1.0, WIDTH = 100, SENS_FWD = 50, SENS_LAT = 35, LINE_HALF = 11, LOST_DIST = 150, ZONE = 120;
  function L2(en, fa) { return { en: en, fa: fa }; }

  // ---- tracks ----
  function seg(path, x0, x1) { return path; }
  function straight(x0, y0, x1, y1) { return [[x0, y0], [x1, y1]]; }
  function barAt(x, y, th) { return { cx: x, cy: y, th: th, len: 50, wid: 140 }; }
  // v2.69: mazes and obstacles. A maze is the free corridors (rectangles, multiples of 20 mm); the walls are a 20 mm ring of solid cells around them.
  function mazeRects(free) {
    var G = 20, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, cx, cy, i, k, rows = [], runs, out = [], open = {};
    free.forEach(function (f) { x0 = Math.min(x0, f[0]); y0 = Math.min(y0, f[1]); x1 = Math.max(x1, f[2]); y1 = Math.max(y1, f[3]); });
    x0 -= 2 * G; y0 -= 2 * G; x1 += 2 * G; y1 += 2 * G;
    function isFree(x, y) { for (var j = 0; j < free.length; j++) if (x >= free[j][0] && x < free[j][2] && y >= free[j][1] && y < free[j][3]) return true; return false; }
    for (cy = y0; cy < y1; cy += G) {
      runs = []; var st = null;
      for (cx = x0; cx < x1; cx += G) {
        var wall = !isFree(cx + G / 2, cy + G / 2) && (isFree(cx - G / 2, cy + G / 2) || isFree(cx + G * 1.5, cy + G / 2) || isFree(cx + G / 2, cy - G / 2) || isFree(cx + G / 2, cy + G * 1.5) || isFree(cx - G / 2, cy - G / 2) || isFree(cx + G * 1.5, cy - G / 2) || isFree(cx - G / 2, cy + G * 1.5) || isFree(cx + G * 1.5, cy + G * 1.5));
        if (wall && st === null) st = cx; if (!wall && st !== null) { runs.push([st, cx]); st = null; }
      }
      if (st !== null) runs.push([st, x1]);
      rows.push({ y: cy, runs: runs });
    }
    // merge runs with the same x range in consecutive rows into one tall rectangle
    rows.forEach(function (row) {
      var seen = {};
      row.runs.forEach(function (r) { var key = r[0] + '|' + r[1]; seen[key] = 1; if (open[key] && open[key].y1 === row.y) open[key].y1 = row.y + G; else { open[key] = { x0: r[0], y0: row.y, x1: r[1], y1: row.y + G }; out.push(open[key]); } });
    });
    return out;
  }
  function build(id, variant) {
    var paths, start, end, endTh = 0, i, pts, extra = [], rects = null, ring = null, noLine = false, zone = 0, noEndBar = false, noFlip = false;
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
    else if (id === 'R10') {   // stop in front of a wall: the hidden test has the wall 200 mm farther
      var wx = variant === 'mirror' ? 1300 : 1100; paths = [[[0, 0], [1600, 0]]]; start = { x: 0, y: 0, th: 0 }; end = [wx - 130, 0]; zone = 35; noEndBar = true; noFlip = true;
      rects = [{ x0: wx, y0: -220, x1: wx + 20, y1: 220 }];
    }
    else if (id === 'R11') {   // a box on the line: stop, wait until it is taken away, then carry on
      var bx = variant === 'mirror' ? 850 : 650; paths = [[[0, 0], [1500, 0]]]; start = { x: 0, y: 0, th: 0 }; end = [1500, 0]; noFlip = true;
      rects = [{ x0: bx, y0: -40, x1: bx + 60, y1: 40, rm: { after: 150, near: 300 } }];
    }
    else if (id === 'R12') {   // a maze with no line: follow the left wall, the exit is marked by a black bar
      var fr = [[-120, -120, 720, 120], [480, -120, 720, 580], [480, 340, 1320, 580], [1080, -120, 1320, 580], [1080, -120, 1920, 120]];
      if (variant === 'mirror') fr = fr.map(function (f) { return [f[0], -f[3], f[2], -f[1]]; });
      paths = []; start = { x: 0, y: 0, th: 0 }; end = [1750, 0]; extra = [barAt(1750, 0, 0)]; noEndBar = true; noFlip = true; noLine = true; rects = mazeRects(fr);
    }
    else if (id === 'R13') {   // sumo: push the block out of the ring (black edge band), never leave the ring yourself. The hidden test has the block on the other side.
      var bp = variant === 'mirror' ? [-60, -230] : [0, 230]; paths = []; start = { x: -200, y: 0, th: 0 }; end = [0, 0]; noEndBar = true; noFlip = true; noLine = true;
      rects = [{ x0: bp[0] - 45, y0: bp[1] - 45, x1: bp[0] + 45, y1: bp[1] + 45, push: true }]; ring = { r: 380, w: 35 };
    }
    else { paths = [[[0, 0], [200, 0]], [[280, 0], [500, 0], [500, 250], [900, 250], [900, 100], [1300, 100], [1300, -200], [1700, -200]]]; start = { x: 0, y: 0, th: 0 }; end = [1700, -200]; endTh = 0; }
    var tr = { id: id, paths: paths, start: start, end: end, bars: noEndBar ? extra : extra.concat([barAt(end[0], end[1], endTh)]) };
    if (rects) tr.rects = rects; if (ring) tr.ring = ring; if (noLine) tr.noLine = true; if (zone) tr.zone = zone;
    if (id === 'R6' || id === 'R7' || id === 'R7b' || id === 'R9') tr.pwm = true; if (id === 'R6') tr.vmax = 0.56; if (id === 'R7') tr.wmax = 0.006; if (id === 'R7b') tr.wmax = 0.004;
    // R9: a speed limit between the first and the second bar (from the moment the sensors reach one until they reach the other: 50 mm ahead of the robot, half a bar = 25 mm)
    if (id === 'R9') tr.vzones = [{ x0: extra[0].cx - 70, x1: extra[1].cx - 80, vmax: 0.45 }];
    if (variant === 'mirror' && !noFlip) {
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
  function onLine(tr, px, py) { if (tr.ring) { var rd = Math.sqrt(px * px + py * py); if (rd <= tr.ring.r && rd >= tr.ring.r - tr.ring.w) return 1; } if (distLine(tr, px, py) <= LINE_HALF) return 1; for (var i = 0; i < tr.bars.length; i++) if (inBar(tr.bars[i], px, py)) return 1; return 0; }

  // ---- simulation ----
  function Sim(kind, asm, track, limit) {
    var self = this; this.kind = kind; this.track = track; this.limit = limit || 5000; this.asm = asm;
    var init = { pins: function () { return self.line | (self.track.rects ? self.distCm(self.dsel) << 3 : 0); }, onOut: function (v) {
      self.flush(); v &= 255;
      // v2.68 hardware PWM unit: a write with bit 7 set is a duty command, not a motor command: bit 6 = wheel (0 left, 1 right), bits 0..5 = duty 0..63 (63 = full). A wheel then runs at its duty while its motor bit is on.
      // v2.69 distance sensor: a write with bits 7..6 = 01 selects what bits 3..7 of the input port report (0 front, 1 left, 2 right; distance in cm, 31 = nothing within 31 cm)
      if (v & 128) self.pduty[(v >> 6) & 1] = Math.min(1, (v & 63) / 63); else if ((v & 192) === 64) self.dsel = v & 3; else self.cmd = v & 15;
    }, noLog: true };
    this.m = kind === 'avr' ? new AVR.Machine(asm.flash, init) : new ARM.Machine(asm.bytes, init);
    this.x = track.start.x; this.y = track.start.y; this.th = track.start.th; this.cmd = 0; this.dsel = 0; this.stillT = 0; this.hist = []; this.pduty = [1, 1, 1, 1]; this.maxDev = 0; this.acc = [0, 0, 0, 0]; this.lastCyc = 0; this.duty = [0, 0, 0, 0]; this.ticks = 0; this.status = 'run'; this.msg = ''; this.still = 0; this.trail = [[this.x, this.y]]; this.sens = 0; this.readSens();
  }
  Sim.prototype.sensorPoint = function (lat) { var c = Math.cos(this.th), s = Math.sin(this.th); return [this.x + SENS_FWD * c - lat * s, this.y + SENS_FWD * s + lat * c]; };
  Sim.prototype.readSens = function () {
    var a = this.sensorPoint(SENS_LAT), b = this.sensorPoint(0), c = this.sensorPoint(-SENS_LAT), tr = this.track;
    this.line = onLine(tr, a[0], a[1]) | (onLine(tr, b[0], b[1]) << 1) | (onLine(tr, c[0], c[1]) << 2); this.sens = this.line;
    if (tr.rects) this.sens |= this.distCm(this.dsel) << 3;   // bits 3..7: the selected distance sensor, in cm (read on demand by the program: pins() above)
  };
  // distance sensors (tracks with obstacles): a ray from the front / left / right of the robot to the nearest solid rectangle, 0..310 mm, reported in cm
  function rayRect(ox, oy, dx, dy, r) {
    var tmin = -Infinity, tmax = Infinity, t1, t2;
    if (dx !== 0) { t1 = (r.x0 - ox) / dx; t2 = (r.x1 - ox) / dx; tmin = Math.max(tmin, Math.min(t1, t2)); tmax = Math.min(tmax, Math.max(t1, t2)); } else if (ox < r.x0 || ox > r.x1) return Infinity;
    if (dy !== 0) { t1 = (r.y0 - oy) / dy; t2 = (r.y1 - oy) / dy; tmin = Math.max(tmin, Math.min(t1, t2)); tmax = Math.min(tmax, Math.max(t1, t2)); } else if (oy < r.y0 || oy > r.y1) return Infinity;
    if (tmax < Math.max(tmin, 0)) return Infinity; return tmin >= 0 ? tmin : 0;
  }
  Sim.prototype.ray = function (ch) {
    var c = Math.cos(this.th), sn = Math.sin(this.th);
    if (ch === 1) return { ox: this.x - 38 * sn, oy: this.y + 38 * c, dx: -sn, dy: c };         // left side (the robot's left is its +90 degrees)
    if (ch === 2) return { ox: this.x + 38 * sn, oy: this.y - 38 * c, dx: sn, dy: -c };         // right side
    return { ox: this.x + SENS_FWD * c, oy: this.y + SENS_FWD * sn, dx: c, dy: sn };            // front
  };
  Sim.prototype.distMm = function (ch) {
    var tr = this.track, q = this.ray(ch), best = Infinity, i, d;
    if (!tr.rects) return Infinity;
    for (i = 0; i < tr.rects.length; i++) if (!tr.rects[i].gone) { d = rayRect(q.ox, q.oy, q.dx, q.dy, tr.rects[i]); if (d < best) best = d; }
    return best;
  };
  Sim.prototype.distCm = function (ch) { var d = this.distMm(ch); return d === Infinity ? 31 : Math.min(31, Math.floor(d / 10)); };
  // the robot body (corners, mid-sides, nose) against the solid rectangles
  var BODY = [[-44, -38], [-44, 38], [46, -38], [46, 38], [0, -38], [0, 38], [62, 0], [46, 0], [-44, 0]];
  Sim.prototype.crashed = function () {
    var tr = this.track, c = Math.cos(this.th), sn = Math.sin(this.th), i, j, px, py, r;
    if (!tr.rects) return false;
    for (j = 0; j < BODY.length; j++) {
      px = this.x + BODY[j][0] * c - BODY[j][1] * sn; py = this.y + BODY[j][0] * sn + BODY[j][1] * c;
      for (i = 0; i < tr.rects.length; i++) { r = tr.rects[i]; if (!r.gone && !r.push && px >= r.x0 && px <= r.x1 && py >= r.y0 && py <= r.y1) return true; }
    }
    return false;
  };
  // v2.71 sumo: a block the robot can push. It moves with the robot (no spinning, no friction): the robot's own move of this tick, or a small nudge away from the robot when it only turns into the block.
  Sim.prototype.bodyIn = function (r) {
    var c = Math.cos(this.th), sn = Math.sin(this.th), j, px, py;
    for (j = 0; j < BODY.length; j++) { px = this.x + BODY[j][0] * c - BODY[j][1] * sn; py = this.y + BODY[j][0] * sn + BODY[j][1] * c; if (px >= r.x0 && px <= r.x1 && py >= r.y0 && py <= r.y1) return true; }
    return false;
  };
  Sim.prototype.pushBlocks = function (dx, dy) {
    var tr = this.track, i, r, k, mx, my, l;
    for (i = 0; i < tr.rects.length; i++) {
      r = tr.rects[i]; if (!r.push) continue;
      for (k = 0; k < 3 && this.bodyIn(r); k++) {
        mx = dx; my = dy;
        if (Math.abs(dx) + Math.abs(dy) < 0.02) { mx = (r.x0 + r.x1) / 2 - this.x; my = (r.y0 + r.y1) / 2 - this.y; l = Math.sqrt(mx * mx + my * my) || 1; mx = 2 * mx / l; my = 2 * my / l; }
        r.x0 += mx; r.x1 += mx; r.y0 += my; r.y1 += my;
      }
    }
  };
  // PWM: the motor bits are averaged over the cycles of each 10 ms tick, so a program that toggles a
  // motor bit quickly (software PWM) runs that wheel at the fraction of time it was on.
  Sim.prototype.flush = function () {
    var now = this.m.cycles, dt = now - this.lastCyc, b; if (dt > 0) for (b = 0; b < 4; b++) if (this.cmd >> b & 1) this.acc[b] += dt * this.pduty[b]; this.lastCyc = now;
  };
  Sim.prototype.tick = function () {
    if (this.status !== 'run') return this.status;
    var t0 = this.m.cycles; this.readSens(); this.m.run(CPT);
    if (this.m.error) { this.status = 'crash'; this.msg = this.m.error; return this.status; }
    this.flush(); var el = Math.max(1, this.m.cycles - t0), d = this.duty, b, idle = true;
    if (this.track.pwm) for (b = 0; b < 4; b++) { d[b] = Math.min(1, this.acc[b] / el); if (this.acc[b] > 0) idle = false; this.acc[b] = 0; }
    else { for (b = 0; b < 4; b++) { d[b] = (this.cmd >> b & 1) * this.pduty[b]; this.acc[b] = 0; } idle = this.cmd === 0; }   // classic missions: the last value written counts
    var vl = d[0] - d[2], vr = d[1] - d[3], v = (vl + vr) / 2 * SPEED, w = (vr - vl) * SPEED / WIDTH;
    var vlim = this.track.vmax || 0, zs = this.track.vzones, zi;
    if (zs) for (zi = 0; zi < zs.length; zi++) if (this.x >= zs[zi].x0 && this.x < zs[zi].x1) vlim = zs[zi].vmax;
    if (vlim && !this.m.halted && Math.abs(v) > vlim) { this.status = 'speeding'; this.msg = 'over the speed limit (' + Math.abs(v).toFixed(2) + ' mm/tick, limit ' + vlim + ')'; return this.status; }
    if (this.track.wmax && !this.m.halted && Math.abs(w) > this.track.wmax) { this.status = 'jerky'; this.msg = 'turned too sharply: the cup spilled (' + Math.abs(w).toFixed(4) + ' rad/tick)'; return this.status; }
    this.x += v * Math.cos(this.th); this.y += v * Math.sin(this.th); this.th += w; this.ticks++;
    if (this.ticks % 4 === 0) this.trail.push([this.x, this.y]);
    this.hist.push([this.sens & 7, Math.round((d[0] - d[2]) * 100) / 100, Math.round((d[1] - d[3]) * 100) / 100, this.track.rects ? this.distCm(0) : -1]); if (this.hist.length > 1500) this.hist.shift();
    // obstacles that go away once the robot has waited near them (R11)
    var still0 = d[0] === 0 && d[1] === 0 && d[2] === 0 && d[3] === 0; this.stillT = still0 ? this.stillT + 1 : 0;
    if (this.track.rects) { var ri, rr0; for (ri = 0; ri < this.track.rects.length; ri++) { rr0 = this.track.rects[ri]; if (rr0.rm && !rr0.gone && this.stillT >= rr0.rm.after && Math.hypot(this.x - (rr0.x0 + rr0.x1) / 2, this.y - (rr0.y0 + rr0.y1) / 2) < rr0.rm.near) rr0.gone = true; }
      this.pushBlocks(v * Math.cos(this.th), v * Math.sin(this.th));
      if (this.crashed()) { this.status = 'crash'; this.msg = 'hit an obstacle'; return this.status; } }
    if (this.track.ring) {
      var q, bc;
      for (q = 0; q < this.track.rects.length; q++) if (this.track.rects[q].push) { bc = Math.hypot((this.track.rects[q].x0 + this.track.rects[q].x1) / 2, (this.track.rects[q].y0 + this.track.rects[q].y1) / 2); if (bc >= this.track.ring.r - this.track.ring.w + 10) { this.status = 'finish'; this.msg = 'the block is over the edge'; return this.status; } }
      if (Math.hypot(this.x, this.y) > this.track.ring.r) { this.status = 'fell'; this.msg = 'drove out of the ring'; return this.status; }
    }
    var dEnd = Math.hypot(this.x - this.track.end[0], this.y - this.track.end[1]);
    if (dEnd < (this.track.zone || ZONE) && idle) { if (++this.still >= 20) { this.status = 'finish'; return this.status; } } else this.still = 0;
    if (this.track.noLine) { if (this.ticks >= this.limit) { this.status = 'timeout'; this.msg = this.cmd === 0 ? 'stopped before the finish' : 'too slow / never finished'; } return this.status; }
    var dl = distLine(this.track, this.x, this.y); if (dl > this.maxDev) this.maxDev = dl;
    if (dl > (this.track.lane || LOST_DIST) && !this.barNear()) { this.status = 'lost'; this.msg = dEnd < 400 && this.ticks > 100 ? 'overshot the finish bar' : 'left the track'; return this.status; }
    if (this.ticks >= this.limit) { this.status = 'timeout'; this.msg = this.cmd === 0 ? 'stopped before the finish' : 'too slow / never finished'; }
    return this.status;
  };
  Sim.prototype.barNear = function () { return false; };
  Sim.prototype.snapshot = function () { return { m: this.m.snapshot(), x: this.x, y: this.y, th: this.th, cmd: this.cmd, pd: this.pduty.slice(), md: this.maxDev, acc: this.acc.slice(), lc: this.lastCyc, duty: this.duty.slice(), ticks: this.ticks, status: this.status, msg: this.msg, still: this.still, tl: this.trail.length, sens: this.sens, dsel: this.dsel, stT: this.stillT, hl: this.hist.length, gone: this.track.rects ? this.track.rects.map(function (r) { return r.gone ? 1 : 0; }) : null, rc: this.track.rects ? this.track.rects.map(function (r) { return [r.x0, r.y0, r.x1, r.y1]; }) : null }; };
  Sim.prototype.restore = function (s) { this.m.restore(s.m); this.x = s.x; this.y = s.y; this.th = s.th; this.cmd = s.cmd; this.pduty = s.pd ? s.pd.slice() : [1, 1, 1, 1]; this.maxDev = s.md; this.acc = s.acc.slice(); this.lastCyc = s.lc; this.duty = s.duty.slice(); this.ticks = s.ticks; this.status = s.status; this.msg = s.msg; this.still = s.still; this.trail.length = s.tl; this.sens = s.sens; this.dsel = s.dsel || 0; this.stillT = s.stT || 0; this.hist.length = Math.min(this.hist.length, s.hl || 0); if (s.gone && this.track.rects) { var gi; for (gi = 0; gi < s.gone.length; gi++) { this.track.rects[gi].gone = !!s.gone[gi]; if (s.rc) { this.track.rects[gi].x0 = s.rc[gi][0]; this.track.rects[gi].y0 = s.rc[gi][1]; this.track.rects[gi].x1 = s.rc[gi][2]; this.track.rects[gi].y1 = s.rc[gi][3]; } } } };
  function compile(kind, src) { return kind === 'avr' ? AVR.assemble(src) : ARM.assemble(src); }
  // v2.54: the robot can also be programmed in the C or Python subsets (sensors = PINB / read(), motors = PORTB / write(m)).
  // toAsm turns such a program into assembly for the chip; errors come back as {line, en, fa}, never thrown.
  function toAsm(kind, lang, src) {
    if (!lang || lang === 'asm') return { ok: true, asm: src };
    var M = lang === 'py' ? PY : CC, r, off = 0, pre = null;
    if (!M) return { ok: false, errors: [{ line: 0, en: 'compiler not available', fa: 'کامپایلر در دسترس نیست' }] };
    // v2.68: Arduino-style C / MicroPython-style Python: a prelude is put in front, the user's line numbers are kept (see robotapi.js)
    if (API) { pre = API.prepare(lang, kind, src); src = pre.src; off = pre.offset; }
    if (pre && pre.errors && pre.errors.length) return { ok: false, errors: pre.errors.map(function (e) { return { line: e.line, en: API.describe(e.code, 'en'), fa: API.describe(e.code, 'fa') }; }) };
    try { r = M.compile(String(src), kind); } catch (e) { return { ok: false, errors: [{ line: 0, en: 'compiler error', fa: 'خطای کامپایلر' }] }; }
    if (!r.ok) return { ok: false, errors: r.errors.map(function (e) { return { line: Math.max(1, e.line - off), en: M.describe(e, 'en'), fa: M.describe(e, 'fa') }; }) };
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
  var HL_REF_TASKS = { R7b: 1, R8: 1, R9: 1, R10: 1, R11: 1, R12: 1, R13: 1 };
  function refSrc(kind, id) { if (REF_PWM[kind][id]) return REF_PWM[kind][id]; if (HL_REF_TASKS[id] && HL) { var r = toAsm(kind, 'c', HL.c[id] || HL.ca[id]); if (r.ok) return r.asm; } return REF[kind]; }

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
    { id: 'R9', optional: true, after: 'R7', title: L2('The school zone', 'ناحیهٔ مدرسه'), pwm: true, brief: L2('Bar 1 starts a school zone with a speed limit of 0.45 mm per tick, bar 2 ends it, bar 3 is the finish. The limit applies from the moment the sensors reach bar 1 until they reach bar 2; outside the zone there is none. Too fast inside and you are disqualified; slow everywhere and you are too late for the time star. Count the bars and change the wheel duty (software PWM) as you cross them. Written for C and Python, assembly works too. Stars: finish without speeding, hidden mirrored track, and be within 1.3x the reference time.', 'نوار ۱ ناحیهٔ مدرسه را با محدودیت سرعت ۰٫۴۵ میلی‌متر در هر گام شروع می‌کند، نوار ۲ آن را تمام می‌کند و نوار ۳ پایان است. محدودیت از لحظه‌ای که سنسورها به نوار ۱ می‌رسند تا لحظه‌ای که به نوار ۲ می‌رسند برقرار است؛ بیرون از ناحیه محدودیتی نیست. داخل ناحیه تندتر بروی رد می‌شوی؛ همه‌جا آهسته بروی برای ستارهٔ زمان دیر است. نوارها را بشمار و هنگام عبور از آن‌ها دیوتی چرخ‌ها را (PWM نرم‌افزاری) عوض کن. برای C و پایتون نوشته شده، با اسمبلی هم می‌شود. ستاره‌ها: تمام‌کردن بدون تخطی از سرعت، مسیر قرینهٔ پنهان، و حداکثر ۱٫۳ برابر زمان مرجع.') },
    { id: 'R10', optional: true, after: 'R4', dist: true, hidden: L2('Hidden: the wall is 200 mm farther', 'پنهان: دیوار ۲۰۰ میلی‌متر دورتر است'), title: L2('Stop before the wall', 'ایست پیش از دیوار'), brief: L2('A wall stands across the end of the line. The distance sensor tells you how far the nearest thing ahead is, in centimetres (0..31, 31 = nothing in range): analogRead(DISTANCE_FRONT) in Arduino C, ADC(Pin(DISTANCE_FRONT)).read() in MicroPython; with registers write 64 to the output port, then read the input port and shift it right by 3. Follow the line and stop with the sensor reading between 5 and 11 cm, without touching the wall. The hidden test puts the wall 200 mm farther, so counting steps will not work. Stars: finish, hidden test, and be within 1.3x the reference time.', 'دیواری انتهای خط را می‌بندد. حسگر فاصله می‌گوید نزدیک‌ترین چیز جلو چند سانتی‌متر دورتر است (۰ تا ۳۱، عدد ۳۱ یعنی چیزی در برد نیست): در C آردوینو analogRead(DISTANCE_FRONT)، در MicroPython ADC(Pin(DISTANCE_FRONT)).read()؛ با ثبات‌ها عدد ۶۴ را در پورت خروجی بنویس، بعد پورت ورودی را بخوان و ۳ بیت به راست ببر. خط را دنبال کن و وقتی حسگر بین ۵ تا ۱۱ سانتی‌متر را نشان می‌دهد بایست، بدون برخورد به دیوار. آزمون پنهان دیوار را ۲۰۰ میلی‌متر دورتر می‌گذارد، پس شمردن گام‌ها جواب نمی‌دهد. ستاره‌ها: رسیدن، آزمون پنهان، و زمان حداکثر ۱٫۳ برابر مرجع.') },
    { id: 'R11', optional: true, after: 'R10', dist: true, hidden: L2('Hidden: the box is 200 mm farther', 'پنهان: جعبه ۲۰۰ میلی‌متر دورتر است'), title: L2('The box on the line', 'جعبه روی خط'), brief: L2('A box sits on the line. Do not touch it: stop in front of it and wait. After you have stood still for 1.5 s someone takes the box away; then carry on to the finish bar. A program that never stops hits the box; one that stops for good never finishes. This is a small state machine: "waiting" and "driving", with the distance sensor as the switch between them. Stars: finish, hidden test (the box is 200 mm farther), and be within 1.3x the reference time.', 'جعبه‌ای روی خط است. به آن نزن: جلوی آن بایست و صبر کن. وقتی ۱٫۵ ثانیه ساکن ماندی کسی جعبه را برمی‌دارد؛ بعد به نوار پایان برو. برنامه‌ای که هرگز نایستد به جعبه می‌خورد و برنامه‌ای که برای همیشه بایستد هرگز نمی‌رسد. این یک ماشین حالت کوچک است: «منتظر» و «در حال رفتن» و حسگر فاصله کلید میان آن‌هاست. ستاره‌ها: رسیدن، آزمون پنهان (جعبه ۲۰۰ میلی‌متر دورتر) و زمان حداکثر ۱٫۳ برابر مرجع.') },
    { id: 'R12', optional: true, after: 'R11', dist: true, hidden: L2('Hidden: the mirrored maze', 'پنهان: پیچ‌وخم قرینه'), title: L2('The maze', 'پیچ‌وخم'), brief: L2('A maze with no line to follow. Three distance sensors look front, left and right (DISTANCE_FRONT, DISTANCE_LEFT, DISTANCE_RIGHT). Find the way out with the left-hand rule: keep a wall on your left, turn left when it opens, turn right when the front is blocked. The exit is marked by a black bar across the corridor: stop on it. Touching a wall ends the run. Stars: finish, hidden test (the mirrored maze), and be within 1.3x the reference time.', 'پیچ‌وخمی بدون خط. سه حسگر فاصله جلو و چپ و راست را می‌بینند (DISTANCE_FRONT و DISTANCE_LEFT و DISTANCE_RIGHT). راه خروج را با قاعدهٔ دست چپ پیدا کن: دیوار را سمت چپ نگه دار، وقتی باز شد به چپ بپیچ و وقتی جلو بسته شد به راست. خروجی با یک نوار سیاه عرض راهرو علامت خورده است: رویش بایست. برخورد به دیوار اجرا را تمام می‌کند. ستاره‌ها: رسیدن، آزمون پنهان (پیچ‌وخم قرینه) و زمان حداکثر ۱٫۳ برابر مرجع.') },
    { id: 'R13', optional: true, after: 'R12', dist: true, hidden: L2('Hidden: the block starts on the other side', 'پنهان: بلوک آن طرف شروع می‌شود'), title: L2('Sumo: push it out', 'سومو: بلوک را بیرون بران'), brief: L2('A sumo ring: its edge is a black band that the line sensors can see. A block stands somewhere inside, and you do not know where. Find it with the front distance sensor (spin until it reads less than 31 cm), then push it over the black edge (its centre on the band is enough). Never drive over the edge yourself: if you see black, back off and turn. The run ends the moment the block is over. Stars: block over the edge, hidden test (the block starts on the other side, so a fixed turn will fail), and be within 1.3x the reference time.', 'یک رینگ سومو: لبه‌اش یک نوار سیاه است که حسگرهای خط می‌بینند. یک بلوک جایی داخل رینگ ایستاده و نمی‌دانی کجاست. با حسگر فاصلهٔ جلو پیدایش کن (بچرخ تا کمتر از ۳۱ سانتی‌متر بخواند) و از لبهٔ سیاه ردش کن (مرکزش روی نوار باشد کافی است). خودت هیچ‌وقت از لبه رد نشو: اگر سیاه دیدی عقب برو و بپیچ. اجرا همان لحظه که بلوک از لبه رد شود تمام می‌شود. ستاره‌ها: بلوک از لبه رد شود، تست پنهان (بلوک آن طرف شروع می‌شود، پس چرخش ثابت جواب نمی‌دهد) و در ۱٫۳ برابر زمان مرجع.') },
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
      res.tests.push({ n: i + 1, name: variants[i] ? (task.hidden || L2('Hidden: mirrored track', 'پنهان: مسیر قرینه')) : L2('Visible track', 'مسیر دیده‌شده'), status: r.status, ticks: r.ticks, msg: r.msg }); res.bytes = r.bytes;
    }
    var ok = res.tests[0].status === 'finish', all = res.tests.every(function (x) { return x.status === 'finish'; });
    res.ok = ok; res.stars = [ok, all, ok && res.tests[0].ticks <= Math.ceil(ref.ticks * (task.id === 'R6' ? 1.02 : 1.3))]; return res;
  }
  return { TASKS: TASKS, REF: REF, REF_PWM: REF_PWM, refSrc: refSrc, build: build, Sim: Sim, compile: compile, toAsm: toAsm, REF_HL: REF_HL, exampleFor: function (lang, id) { return HL ? HL.exampleFor(lang, id) : ''; }, apiExample: function (lang, id) { return HL ? HL.apiExample(lang, id) : ''; }, judge: judge, runTrack: runTrack, refTicks: refTicks, CPT: CPT, LINE_HALF: LINE_HALF, SENS_FWD: SENS_FWD, SENS_LAT: SENS_LAT, WIDTH: WIDTH };
});
