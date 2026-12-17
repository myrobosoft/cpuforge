/*
 * arcade.js — "Maze Bot": a small game that runs on the PLAYER'S OWN CPU, one frame at a time.
 * No DOM. The CPU is the game logic; the "video chip" (UI) only draws what the CPU outputs.
 *
 * Hardware contract (like a tiny arcade board):
 *   RAM[0..7]   maze rows, loaded by the board before the program starts (bit x of row y = wall)
 *   IN          joystick, read once per frame: 0 none, 1 up, 2 down, 4 left, 8 right
 *   OUT x5      at the start of every frame: player x, player y, ghost x, ghost y, status (0 ok, 1 caught)
 *   A frame ends when the program is about to read the joystick again.
 * The video chip owns the pellets, the score and the sprites (so the player can redesign the character).
 */
(function (root, factory) {
  var api = factory(typeof module === 'object' && module.exports ? require('./cpu.js') : root.CPU);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Arcade = api;
})(typeof self !== 'undefined' ? self : this, function (CPU) {
  'use strict';
  var N = 8, FRAME_LIMIT = 20000;

  var DEFAULT_MAZE = [255, 129, 189, 129, 161, 133, 129, 255]; // 8 rows, bit0 = x 0
  // row strings (x = 0..7) for readability: '#' wall
  function mazeRows(m) { return m.map(function (r) { var s = ''; for (var x = 0; x < N; x++) s += (r >> x) & 1 ? '#' : '.'; return s; }); }

  var PROGRAM = [
    '; Maze Bot — the game runs on YOUR CPU. One frame = one pass of "loop".',
    '; RAM[0..7] = maze rows (bit x = wall). RAM[8] = frame counter.',
    '; Per frame: OUT px, py, gx, gy, status  then  IN joystick (1 up, 2 down, 4 left, 8 right).',
    '  LDI R0, 1        ; player x',
    '  LDI R1, 1        ; player y',
    '  LDI R2, 6        ; ghost x',
    '  LDI R3, 6        ; ghost y',
    'loop:',
    '  OUT R0',
    '  OUT R1',
    '  OUT R2',
    '  OUT R3',
    '  CMP R0, R2       ; caught? (same cell as the ghost)',
    '  JNZ ok',
    '  CMP R1, R3',
    '  JNZ ok',
    '  LDI R6, 1',
    '  OUT R6           ; status = 1: caught',
    '  HLT',
    'ok:',
    '  LDI R6, 0',
    '  OUT R6           ; status = 0',
    '  IN R7            ; joystick',
    '  MOV R4, R0       ; candidate x',
    '  MOV R5, R1       ; candidate y',
    '  MOV R6, R7',
    '  SHR R6           ; carry = bit 0 = up',
    '  JNC nu',
    '  DEC R5',
    'nu:',
    '  SHR R6           ; carry = down',
    '  JNC nd',
    '  INC R5',
    'nd:',
    '  SHR R6           ; carry = left',
    '  JNC nl',
    '  DEC R4',
    'nl:',
    '  SHR R6           ; carry = right',
    '  JNC nr',
    '  INC R4',
    'nr:',
    '  CALL wall        ; carry = 1 if cell (R4,R5) is a wall',
    '  JC ghost',
    '  MOV R0, R4       ; not a wall: move',
    '  MOV R1, R5',
    'ghost:',
    '  LD R4, [8]       ; the ghost moves every second frame',
    '  INC R4',
    '  ST [8], R4',
    '  SHR R4',
    '  JNC loop',
    '  MOV R4, R2',
    '  MOV R5, R3',
    '  CMP R0, R2       ; carry = 1 if player is left of ghost',
    '  JZ vert',
    '  JC gleft',
    '  INC R4',
    '  JMP gtry',
    'gleft:',
    '  DEC R4',
    '  JMP gtry',
    'vert:',
    '  CMP R1, R3',
    '  JC gup',
    '  INC R5',
    '  JMP gtry',
    'gup:',
    '  DEC R5',
    'gtry:',
    '  CALL wall',
    '  JC loop          ; blocked: ghost stays',
    '  MOV R2, R4',
    '  MOV R3, R5',
    '  JMP loop',
    '',
    '; wall: in R4 = x, R5 = y   out: carry = 1 if wall   (clobbers R6, R7)',
    'wall:',
    '  LDX R6, [R5]     ; row byte',
    '  MOV R7, R4',
    'wl:',
    '  CMPI R7, 0',
    '  JZ wd',
    '  SHR R6',
    '  DEC R7',
    '  JMP wl',
    'wd:',
    '  SHR R6           ; carry = the wall bit',
    '  RET',
    ''
  ].join('\n');

  // 8x8 sprites as 8 row bytes (bit 7 = leftmost pixel)
  var SPRITES = {
    p0: [0x18, 0x3C, 0x5A, 0x7E, 0x7E, 0x3C, 0x24, 0x66], // robot, feet apart
    p1: [0x18, 0x3C, 0x5A, 0x7E, 0x7E, 0x3C, 0x24, 0x24], // robot, feet together (walk frame)
    g: [0x00, 0x7E, 0xDB, 0xFF, 0xFF, 0xFF, 0xDB, 0x00]   // glitch bug
  };

  function spriteRows(arr) { return arr.map(function (b) { var s = ''; for (var i = 7; i >= 0; i--) s += (b >> i) & 1 ? '#' : '.'; return s; }); }

  // cells the player can reach from the start (1,1): only those hold pellets
  function openCells(maze) {
    var seen = {}, q = [9], l = [];
    if ((maze[1] >> 1) & 1) return l;
    seen[9] = 1;
    while (q.length) {
      var k = q.shift(), x = k % N, y = (k - x) / N; l.push(k);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = x + d[0], ny = y + d[1];
        if (nx < 0 || ny < 0 || nx >= N || ny >= N || ((maze[ny] >> nx) & 1)) return;
        var nk = ny * N + nx; if (!seen[nk]) { seen[nk] = 1; q.push(nk); }
      });
    }
    return l;
  }

  function validateMaze(maze) {
    var e = [];
    if (!Array.isArray(maze) || maze.length !== N) return ['maze must have 8 rows'];
    for (var i = 0; i < N; i++) { if (!(maze[i] >= 0 && maze[i] <= 255)) e.push('bad row ' + i); }
    if (e.length) return e;
    if ((maze[1] >> 1) & 1) e.push('player start cell (1,1) must be free');
    if ((maze[6] >> 6) & 1) e.push('ghost start cell (6,6) must be free');
    for (var k = 0; k < N; k++) { if (!((maze[0] >> k) & 1) || !((maze[7] >> k) & 1) || !(maze[k] & 1) || !((maze[k] >> 7) & 1)) { e.push('the border must stay solid (programs may not check bounds)'); break; } }
    return e;
  }

  function Game(cfg, source, maze) {
    this.cfg = CPU.normalize(cfg); this.maze = (maze || DEFAULT_MAZE).slice();
    this.errors = []; this.ok = false; this.pellets = {};
    var me = validateMaze(this.maze);
    if (me.length) { this.errors = me.map(function (m) { return { en: m }; }); this.stage = 'maze'; return; }
    var isa = CPU.buildISA(this.cfg);
    if (!isa.ok) { this.errors = isa.errors; this.stage = 'design'; return; }
    if (this.cfg.memWords < 16) { this.errors = [{ en: 'This game needs at least 16 RAM words' }]; this.stage = 'design'; return; }
    var asm = CPU.assemble(source, this.cfg, isa);
    if (!asm.ok) { this.errors = asm.errors; this.stage = 'asm'; return; }
    this.asm = asm; this.cost = CPU.cost(this.cfg, isa); this.ok = true; this.stage = 'run';
    this.reset();
  }
  Game.prototype.reset = function () {
    this.m = new CPU.Machine(this.cfg, this.asm, { mem: this.maze.slice() });
    this.frame = 0; this.score = 0; this.eaten = { 9: 1 }; this.total = openCells(this.maze).length; // the start cell holds no pellet (pre-eaten)
    this.cyclesLast = 0; this.warn = null; this.done = null; this.state = { px: 1, py: 1, gx: 6, gy: 6, st: 0 };
    this.runToInput(0);
    this.readState(true);
  };
  Game.prototype.atInput = function () { var d = this.m.dec[this.m.pc]; return d && d.e && d.e.m === 'IN' && this.m.input.length === 0; };
  Game.prototype.runToInput = function (joy) {
    var m = this.m, c0 = m.cycles; m.out = []; m.input = joy === 0 && this.frame === 0 && m.cycles === 0 ? [] : m.input;
    var guard = 0;
    while (!m.halted && !m.error && !(guard > 0 && this.atInput())) { m.step(); guard++; if (m.cycles - c0 > FRAME_LIMIT) { this.warn = 'frame-limit'; break; } }
    this.cyclesLast = m.cycles - c0;
  };
  Game.prototype.readState = function (initial) {
    var o = this.m.out.map(function (x) { return x.v; });
    if (o.length >= 5) {
      var t = o.slice(-5), s = this.state;
      s.px = t[0]; s.py = t[1]; s.gx = t[2]; s.gy = t[3]; s.st = t[4];
    } else if (!initial) this.warn = this.warn || 'protocol';
    var s2 = this.state, k = s2.py * N + s2.px;
    if (s2.px >= 0 && s2.px < N && s2.py >= 0 && s2.py < N && !((this.maze[s2.py] >> s2.px) & 1) && !this.eaten[k]) { this.eaten[k] = 1; this.score += 10; }
    if (this.m.error) this.done = 'error';
    else if (this.state.st === 1) this.done = 'caught';
    else if (Object.keys(this.eaten).length >= this.total) this.done = 'win';
  };
  // joy: 0 none, 1 up, 2 down, 4 left, 8 right
  Game.prototype.stepFrame = function (joy) {
    if (!this.ok || this.done || this.m.halted) return false;
    this.m.input = [joy & 15]; this.frame++;
    this.runToInput(joy);
    this.readState(false);
    if (this.m.halted && !this.done) this.done = this.state.st === 1 ? 'caught' : 'halt';
    return true;
  };
  Game.prototype.stepInstr = function () { if (!this.ok || this.m.halted || this.m.error) return null; return this.m.step(); };
  Game.prototype.snapshot = function () {
    var m = this.m;
    return JSON.stringify({ r: m.regs, mem: m.mem, pc: m.pc, z: m.z, c: m.c, n: m.n, st: m.stack, inp: m.input, out: m.out, cy: m.cycles, ins: m.instrs, h: m.halted, er: m.error,
      f: this.frame, sc: this.score, ea: this.eaten, cl: this.cyclesLast, w: this.warn, d: this.done, s: this.state });
  };
  Game.prototype.restore = function (snap) {
    var o = JSON.parse(snap), m = this.m;
    m.regs = o.r; m.mem = o.mem; m.pc = o.pc; m.z = o.z; m.c = o.c; m.n = o.n; m.stack = o.st; m.input = o.inp; m.out = o.out; m.cycles = o.cy; m.instrs = o.ins; m.halted = o.h; m.error = o.er;
    this.frame = o.f; this.score = o.sc; this.eaten = o.ea; this.cyclesLast = o.cl; this.warn = o.w; this.done = o.d; this.state = o.s;
  };
  Game.prototype.fps = function () { return this.cyclesLast ? this.cost.mhz * 1e6 / this.cyclesLast : 0; };

  // ---- challenges on the Maze Bot -------------------------------------------------
  function lcg(seed) { var a = seed >>> 0; return function () { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a >>> 8; }; }
  var SCRIPT = []; (function () { var r = lcg(7), d = [1, 2, 4, 8, 8, 2, 4, 0]; for (var i = 0; i < 60; i++) SCRIPT.push(d[r() % d.length]); })();
  function trace(cfg, source, joys, maze) {
    var g = new Game(cfg, source, maze); if (!g.ok) return { ok: false, game: g };
    var tr = [], cyc = 0, bad = null;
    for (var i = 0; i < joys.length && !g.done; i++) { g.stepFrame(joys[i]); cyc += g.cyclesLast; var s = g.state; tr.push([s.px, s.py, s.gx, s.gy, s.st].join(',')); if (g.m.error) { bad = g.m.error; break; } }
    return { ok: true, game: g, trace: tr, cycles: cyc, error: bad };
  }
  var REF_TRACE = trace(CPUref(), PROGRAM, SCRIPT);
  function CPUref() { return CPU.PRESETS.classic8; }
  var BUGGY = PROGRAM.replace('  CALL wall        ; carry = 1 if cell (R4,R5) is a wall\n', [
    '  CMP R4, R0       ; did x change?', '  JZ chk', '  CMP R5, R1       ; did y change?', '  JZ chk',
    '  MOV R0, R4       ; diagonal move: fast path', '  MOV R1, R5', '  JMP ghost', 'chk:', '  CALL wall        ; carry = 1 if cell (R4,R5) is a wall', ''].join('\n'));
  var FLAG = 'FLAG{diagonal-skips-the-wall-check}';
  function wallAt(maze, x, y) { return (maze[y] >> x) & 1; }

  // speed: identical behaviour on the standard script, fewer total cycles than the starter
  function judgeSpeed(cfg, source) {
    var r = trace(cfg, source, SCRIPT); if (!r.ok) return { stage: r.game.stage, errors: r.game.errors, ok: false };
    var base = trace(cfg, PROGRAM, SCRIPT).cycles, same = !r.error && r.trace.length === REF_TRACE.trace.length && r.trace.every(function (x, i) { return x === REF_TRACE.trace[i]; });
    var ratio = same ? r.cycles / base : null;
    return { stage: 'run', same: same, cycles: r.cycles, base: base, ratio: ratio, error: r.error, stars: [same, same && ratio <= 0.9, same && ratio <= 0.8], ok: same };
  }
  // attack: a joystick sequence (<= 20 frames) that puts the player inside a wall of the BUGGY build
  function judgeAttack(cfg, joys) {
    if (!Array.isArray(joys) || joys.length < 1 || joys.length > 20 || joys.some(function (j) { return !(j >= 0 && j <= 15); })) return { ok: false, bad: true };
    var g = new Game(cfg, BUGGY, DEFAULT_MAZE); if (!g.ok) return { ok: false, errors: g.errors };
    var path = [[g.state.px, g.state.py]];
    for (var i = 0; i < joys.length && !g.done; i++) { g.stepFrame(joys[i]); path.push([g.state.px, g.state.py]); if (wallAt(DEFAULT_MAZE, g.state.px, g.state.py)) return { ok: true, flag: FLAG, path: path, frames: i + 1 }; }
    return { ok: false, path: path };
  }
  // defence: the patched program must keep the player out of walls for any input AND keep the standard behaviour
  function judgeFix(cfg, source) {
    var r = trace(cfg, source, SCRIPT); if (!r.ok) return { stage: r.game.stage, errors: r.game.errors, ok: false };
    var same = !r.error && r.trace.length === REF_TRACE.trace.length && r.trace.every(function (x, i) { return x === REF_TRACE.trace[i]; });
    var rnd = lcg(99), joys = []; for (var i = 0; i < 300; i++) joys.push(rnd() % 16);
    var g = new Game(cfg, source, DEFAULT_MAZE), inWall = null;
    for (i = 0; i < joys.length && !g.done; i++) { g.stepFrame(joys[i]); if (g.m.error) break; if (wallAt(DEFAULT_MAZE, g.state.px, g.state.py)) { inWall = i + 1; break; } }
    return { stage: 'run', same: same, inWall: inWall, ok: same && inWall === null };
  }

  var OPT = "; mask table RAM[16..23] = 1<<x\n  LDI R4, 1\n  LDI R5, 16\ninit:\n  STX [R5], R4\n  SHL R4\n  INC R5\n  CMPI R5, 24\n  JNZ init\n  LDI R0, 1\n  LDI R1, 1\n  LDI R2, 6\n  LDI R3, 6\nloop:\n  OUT R0\n  OUT R1\n  OUT R2\n  OUT R3\n  CMP R0, R2\n  JNZ ok\n  CMP R1, R3\n  JNZ ok\n  LDI R6, 1\n  OUT R6\n  HLT\nok:\n  LDI R6, 0\n  OUT R6\n  IN R7\n  MOV R4, R0\n  MOV R5, R1\n  SHR R7\n  JNC nu\n  DEC R5\nnu:\n  SHR R7\n  JNC nd\n  INC R5\nnd:\n  SHR R7\n  JNC nl\n  DEC R4\nnl:\n  SHR R7\n  JNC nr\n  INC R4\nnr:\n  CALL wall\n  JNZ ghost\n  MOV R0, R4\n  MOV R1, R5\nghost:\n  LD R4, [8]\n  INC R4\n  ST [8], R4\n  SHR R4\n  JNC loop\n  MOV R4, R2\n  MOV R5, R3\n  CMP R0, R2\n  JZ vert\n  JC gleft\n  INC R4\n  JMP gtry\ngleft:\n  DEC R4\n  JMP gtry\nvert:\n  CMP R1, R3\n  JC gup\n  INC R5\n  JMP gtry\ngup:\n  DEC R5\ngtry:\n  CALL wall\n  JNZ loop\n  MOV R2, R4\n  MOV R3, R5\n  JMP loop\nwall:\n  LDX R6, [R5]\n  ADDI R4, 16\n  LDX R7, [R4]\n  ADDI R4, 240\n  AND R6, R7\n  RET\n";
  return { OPT: OPT, Game: Game, judgeSpeed: judgeSpeed, judgeAttack: judgeAttack, judgeFix: judgeFix, BUGGY: BUGGY, FLAG: FLAG, SCRIPT: SCRIPT, PROGRAM: PROGRAM, DEFAULT_MAZE: DEFAULT_MAZE, SPRITES: SPRITES, N: N, mazeRows: mazeRows, spriteRows: spriteRows, validateMaze: validateMaze, openCells: openCells };
});
