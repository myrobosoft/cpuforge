/*
 * iconcode.js — "Icon code": program a little robot with picture buttons. No DOM here.
 * A program is a list of nodes:  'F' forward · 'L' 'R' turn · 'J' jump one cell
 *   { r: n, b: [...] } repeat · { c: 1 } run "my command" · { u: [...] } repeat until every star is taken
 *   { i: 'ahead' | 'water' | 'left', t: [...], e: [...] } if / else
 * Maps: '.' floor · '*' floor with a star · '~' water · '#' or nothing = wall · > < ^ v = the robot (on floor).
 */
(function (root) {
  'use strict';
  var DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]], FACE = { '>': 0, 'v': 1, '<': 2, '^': 3 }, MAX = 400;
  function L2(en, fa) { return { en: en, fa: fa }; }

  // compact notation for the reference solutions: F L R J A · 3[..] · U[..] · ?ahead[..|..]
  function parse(src) {
    var s = src.replace(/\s+/g, ''), i = 0;
    function list() {
      var out = [], m;
      while (i < s.length && s[i] !== ']' && s[i] !== '|') {
        if ('FLRJ'.indexOf(s[i]) >= 0) out.push(s[i++]);
        else if (s[i] === 'A') { i++; out.push({ c: 1 }); }
        else if (s[i] === 'U') { i += 2; out.push({ u: list() }); i++; }
        else if ((m = /^(\d)\[/.exec(s.slice(i)))) { i += 2; out.push({ r: +m[1], b: list() }); i++; }
        else if ((m = /^\?(ahead|water|left)\[/.exec(s.slice(i)))) { i += m[0].length; var t = list(); i++; var e = list(); i++; out.push({ i: m[1], t: t, e: e }); }
        else throw new Error('bad program at ' + s.slice(i));
      }
      return out;
    }
    return list();
  }
  function size(list) {
    return (list || []).reduce(function (n, x) { return n + 1 + (typeof x === 'string' ? 0 : size(x.b) + size(x.u) + size(x.t) + size(x.e)); }, 0);
  }
  function world(level) {
    var w = { cells: level.map.map(function (r) { return r.split(''); }), x: 0, y: 0, d: 0, stars: 0, total: 0 };
    w.w = Math.max.apply(null, w.cells.map(function (r) { return r.length; })); w.h = w.cells.length;
    w.cells.forEach(function (row, y) {
      row.forEach(function (c, x) {
        if (c in FACE) { w.x = x; w.y = y; w.d = FACE[c]; row[x] = '.'; }
        if (c === '*') w.total++;
      });
    });
    return w;
  }
  function at(w, x, y) { var r = w.cells[y]; return r && r[x] || '#'; }
  function floor(c) { return c === '.' || c === '*'; }
  function sense(w, cond) {
    var d = cond === 'left' ? (w.d + 3) % 4 : w.d, c = at(w, w.x + DIRS[d][0], w.y + DIRS[d][1]);
    return cond === 'water' ? c === '~' : floor(c);
  }

  // Runs the whole program and returns every step, so the screen can replay it at any speed.
  // main / mine: node lists. end: 'win' | 'wall' | 'water' | 'short' (finished, stars left) | 'long' (ran too long)
  function run(level, main, mine) {
    var w = world(level), steps = [], end = null, budget = MAX * 4;
    function snap(id, op) { steps.push({ id: id, op: op, x: w.x, y: w.y, d: w.d, got: w.stars, taken: taken.slice() }); }
    var taken = [];
    function move(n, id, op) {
      var nx = w.x + DIRS[w.d][0] * n, ny = w.y + DIRS[w.d][1] * n;
      if (n === 2 && at(w, w.x + DIRS[w.d][0], w.y + DIRS[w.d][1]) === '#') { snap(id, op); end = 'wall'; return; }
      var c = at(w, nx, ny);
      if (!floor(c)) { if (c === '~') { w.x = nx; w.y = ny; } snap(id, op); end = c === '~' ? 'water' : 'wall'; return; }
      w.x = nx; w.y = ny;
      if (c === '*') { w.cells[ny][nx] = '.'; w.stars++; taken.push(nx + ',' + ny); }
      snap(id, op);
      if (w.stars === w.total) end = 'win';
    }
    function exec(list, path, depth) {
      for (var k = 0; k < list.length && !end; k++) {
        var x = list[k], id = path + k;
        if (--budget < 0 || steps.length >= MAX) { end = 'long'; return; }
        if (x === 'F') move(1, id, x);
        else if (x === 'J') move(2, id, x);
        else if (x === 'L' || x === 'R') { w.d = (w.d + (x === 'R' ? 1 : 3)) % 4; snap(id, x); }
        else if (x.r) for (var j = 0; j < x.r && !end; j++) exec(x.b, id + '.b.', depth);
        else if (x.c) { if (depth >= 20) end = 'long'; else exec(mine || [], 'A.', depth + 1); }
        else if (x.u) while (!end) { var before = steps.length; exec(x.u, id + '.u.', depth); if (steps.length === before || --budget < 0) end = end || 'long'; }
        else if (x.i) { if (sense(w, x.i)) exec(x.t, id + '.t.', depth); else exec(x.e, id + '.e.', depth); }
      }
    }
    exec(main, '', 0);
    return { steps: steps, end: end || 'short', got: w.stars, total: w.total };
  }
  // ★ solved · ★★ within two blocks of the best we know · ★★★ as short as that (or shorter)
  function stars(level, result, main, mine) {
    if (result.end !== 'win') return 0;
    var n = size(main) + (usesMine(main) ? size(mine) : 0);
    return n <= level.par ? 3 : n <= level.par + 2 ? 2 : 1;
  }
  function usesMine(list) { return (list || []).some(function (x) { return typeof x !== 'string' && (x.c || usesMine(x.b) || usesMine(x.u) || usesMine(x.t) || usesMine(x.e)); }); }

  var CHAPTERS = [
    { id: 1, name: L2('Step by step', 'قدم‌به‌قدم'), intro: L2('A program is a list of orders, done one after another.', 'برنامه یعنی فهرستی از دستورها که به ترتیب اجرا می‌شوند.') },
    { id: 2, name: L2('Repeat', 'تکرار'), intro: L2('Do not write the same order again and again: put it in a repeat box.', 'یک دستور را بارها ننویس: آن را داخل جعبهٔ تکرار بگذار.') },
    { id: 3, name: L2('My command', 'دستور خودم'), intro: L2('Teach the robot a new command once, then use it wherever you need it. Programmers call this a function.', 'یک بار دستور تازه‌ای به ربات یاد بده و هرجا لازم شد صدایش بزن. برنامه‌نویس‌ها به این «تابع» می‌گویند.') },
    { id: 4, name: L2('Think!', 'فکر کن!'), intro: L2('Let the robot look around and decide by itself: if … else, and repeat until done.', 'بگذار ربات اطرافش را ببیند و خودش تصمیم بگیرد: اگر … وگرنه، و «تا تمام شدن تکرار کن».') }
  ];
  function lv(id, ch, title, tip, map, allow, ref) { return { id: id, ch: ch, title: title, tip: tip, map: map, allow: allow.split(' '), ref: ref }; }
  var LEVELS = [
    lv('I1', 1, L2('First steps', 'اولین قدم‌ها'), L2('Tap ⬆ three times, then press ▶.', 'سه بار ⬆ را بزن و بعد ▶ را.'), ['>..*'], 'F', ['FFF']),
    lv('I2', 1, L2('Two stars', 'دو ستاره'), L2('Collect every star.', 'همهٔ ستاره‌ها را جمع کن.'), ['>.*.*'], 'F', ['FFFF']),
    lv('I3', 1, L2('Turn right', 'بپیچ به راست'), L2('↻ turns the robot; it does not move it. Think from the robot’s side.', '↻ ربات را می‌چرخاند و جابه‌جا نمی‌کند. از چشم ربات نگاه کن.'), ['>..', '##.', '##*'], 'F L R', ['FFRFF']),
    lv('I4', 1, L2('Turn left', 'بپیچ به چپ'), L2('This time the path goes up.', 'این بار راه به بالا می‌رود.'), ['##*', '##.', '>..'], 'F L R', ['FFLFF']),
    lv('I5', 1, L2('Jump!', 'بپر!'), L2('Water is wet. ⤴ jumps over one square of it.', 'آب خیس است. ⤴ از روی یک خانهٔ آب می‌پرد.'), ['>.~.~.*'], 'F J', ['FJJF']),
    lv('I6', 1, L2('All together', 'همه با هم'), L2('Walk, turn and jump.', 'راه برو، بپیچ و بپر.'), ['>..', '##~', '##.', '##*'], 'F L R J', ['FFRJF']),
    lv('I7', 2, L2('A long road', 'راه دراز'), L2('Tap 🔁, set the number, and put one ⬆ inside.', '🔁 را بزن، عدد را تنظیم کن و یک ⬆ داخلش بگذار.'), ['>......*'], 'F rep', ['7[F]']),
    lv('I8', 2, L2('Around the square', 'دور میدان'), L2('One side and a turn… three times. A repeat box can sit inside another one.', 'یک ضلع و یک پیچ… سه بار. یک جعبهٔ تکرار می‌تواند داخل جعبهٔ دیگر باشد.'), ['>...*', '.###.', '.###.', '.###.', '*...*'], 'F L R rep', ['3[4[F]R]']),
    lv('I9', 2, L2('Stairs', 'پله‌ها'), L2('Find the shape that comes again and again.', 'شکلی را که مدام تکرار می‌شود پیدا کن.'), ['>.##', '#..#', '##..', '###*'], 'F L R rep', ['3[FRFL]']),
    lv('I10', 2, L2('Frog', 'قورباغه'), L2('Jump, jump, jump…', 'بپر، بپر، بپر…'), ['>~.~.~.~*'], 'F J rep', ['4[J]']),
    lv('I11', 2, L2('Zigzag', 'زیگزاگ'), L2('Two steps, turn right, two steps, turn left.', 'دو قدم، راست، دو قدم، چپ.'), ['>.*###', '##.###', '##..*#', '####.#', '####..*'], 'F L R rep', ['3[2[F]R2[F]L]']),
    lv('I12', 3, L2('Four arms', 'چهار بازو'), L2('Make “my command” fetch one star and come back. Then turn and do it again.', '«دستور خودم» را طوری بساز که یک ستاره بیاورد و برگردد. بعد بپیچ و دوباره.'), ['##*##', '##.##', '*.^.*', '##.##', '##*##'], 'F L R rep mine', ['4[AL]', 'FFRRFF']),
    lv('I13', 3, L2('Three rocks', 'سه صخره'), L2('Teach the robot to go around one rock.', 'به ربات یاد بده یک صخره را دور بزند.'), ['#.........', '>.#*.#*.#*'], 'F L R rep mine', ['3[A]', 'FLFRFFRFL']),
    lv('I14', 3, L2('River square', 'میدان رودخانه'), L2('Every side of the square is the same.', 'همهٔ ضلع‌های میدان مثل هم‌اند.'), ['>.~.*', '.###.', '~###~', '.###.', '*.~.*'], 'F L R J rep mine', ['3[AR]', 'FJF']),
    lv('I15', 4, L2('Look ahead', 'جلو را ببین'), L2('“Until done”: if there is road ahead, walk; else turn right.', '«تا تمام شود»: اگر جلو راه هست برو، وگرنه به راست بپیچ.'), ['>.....', '#####.', '....#.', '.#*.#.', '.####.', '......'], 'F L R until if:ahead', ['U[?ahead[F|R]]']),
    lv('I16', 4, L2('Rivers', 'رودخانه‌ها'), L2('If there is water ahead, jump; else walk.', 'اگر جلو آب است بپر، وگرنه برو.'), ['>.~..~.~...~.*'], 'F J until if:water', ['U[?water[J|F]]']),
    lv('I17', 4, L2('Left or right', 'چپ یا راست'), L2('No road ahead? Then look to the left: you can put an “if” inside an “else”.', 'جلو راه نیست؟ چپ را نگاه کن: می‌شود یک «اگر» را داخل «وگرنه» گذاشت.'), ['>..####', '##.#..*', '##.#.##', '##...##'], 'F L R until if:ahead if:left', ['U[?ahead[F|?left[L|R]]]']),
    lv('I18', 4, L2('The great spiral', 'مارپیچ بزرگ'), L2('Water, corners and a lot of road: one small program does it all.', 'آب، پیچ و راهی دراز: یک برنامهٔ کوچک از پسِ همه برمی‌آید.'), ['>.~...', '#####.', '....#~', '~#*.#.', '.####.', '..~...'], 'F L R J until if:water if:ahead', ['U[?water[J|?ahead[F|R]]]'])
  ];
  LEVELS.forEach(function (l) { l.main = parse(l.ref[0]); l.mine = l.ref[1] ? parse(l.ref[1]) : []; l.par = size(l.main) + size(l.mine); });

  // the same program written the way a text language would say it
  var COND = { ahead: 'road_ahead()', water: 'water_ahead()', left: 'road_left()' }, WORD = { F: 'forward()', L: 'turn_left()', R: 'turn_right()', J: 'jump()' };
  function toText(main, mine) {
    var out = [];
    function walk(list, pad) {
      if (!list.length) { out.push(pad + 'pass'); return; }
      list.forEach(function (x) {
        if (typeof x === 'string') out.push(pad + WORD[x]);
        else if (x.r) { out.push(pad + 'for i in range(' + x.r + '):'); walk(x.b, pad + '    '); }
        else if (x.c) out.push(pad + 'my_command()');
        else if (x.u) { out.push(pad + 'while stars_left():'); walk(x.u, pad + '    '); }
        else { out.push(pad + 'if ' + COND[x.i] + ':'); walk(x.t, pad + '    '); if (x.e.length) { out.push(pad + 'else:'); walk(x.e, pad + '    '); } }
      });
    }
    if (usesMine(main) || mine && mine.length) { out.push('def my_command():'); walk(mine || [], '    '); out.push(''); }
    walk(main, '');
    return out.join('\n');
  }
  var api = { parse: parse, size: size, world: world, run: run, stars: stars, usesMine: usesMine, toText: toText, LEVELS: LEVELS, CHAPTERS: CHAPTERS, DIRS: DIRS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.IconCode = api;
})(typeof window !== 'undefined' ? window : this);
