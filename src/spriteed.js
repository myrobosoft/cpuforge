/*
 * spriteed.js — the maths behind the sprite / picture painter. No DOM.
 *   CHIP-8 sprite  : 8 columns x 1..15 rows, one byte per row  ->  "label:" + "DB 0x.., ..." lines (and back)
 *   CHIP-8 screen  : a 64x32 picture -> a complete program that draws it with DRW (chunks of 8 columns x <=15 rows)
 *   VM8 picture    : a 16x16 picture -> a complete program that PLOTs it (the ROM holds only 192 bytes: the result says how many it needs)
 * Every generator is tested by RUNNING its output on the real emulator and comparing the screen pixel by pixel.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SpriteEd = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MAX_ROWS = 15, VM8_ROM = 192;

  function hex2(v) { return '0x' + ('0' + (v & 255).toString(16).toUpperCase()).slice(-2); }
  function cleanName(n, fallback) { n = String(n || '').replace(/[^A-Za-z0-9_]/g, '').replace(/^\d+/, ''); return n ? n.slice(0, 16) : fallback; }

  // ---- sprite rows <-> text ------------------------------------------------------------------------------------
  function spriteToDB(name, rows) {
    name = cleanName(name, 'sprite'); rows = (rows || []).slice(0, MAX_ROWS).map(function (r) { return r & 255; });
    if (!rows.length) rows = [0];
    var out = [name + ':'];
    for (var i = 0; i < rows.length; i += 8) out.push('  DB ' + rows.slice(i, i + 8).map(hex2).join(', '));
    return out.join('\n');
  }
  function parseByte(tok) {
    tok = String(tok).trim();
    if (/^0x[0-9a-f]{1,2}$/i.test(tok)) return parseInt(tok, 16);
    if (/^0b[01]{1,8}$/i.test(tok)) return parseInt(tok.slice(2), 2);
    if (/^\d{1,3}$/.test(tok) && +tok < 256) return +tok;
    return null;
  }
  // every "label:" followed by DB lines (up to 15 bytes) -> [{ name, rows }]
  function parseSprites(src) {
    var lines = String(src || '').split('\n'), out = [], cur = null, i;
    function flush() { if (cur && cur.rows.length && cur.rows.length <= MAX_ROWS) out.push(cur); cur = null; }
    for (i = 0; i < lines.length; i++) {
      var ln = lines[i].replace(/;.*/, '').trim(); if (!ln) continue;
      var lm = /^([A-Za-z_]\w*):\s*(.*)$/.exec(ln);
      if (lm) { flush(); cur = { name: lm[1], rows: [] }; ln = lm[2].trim(); if (!ln) continue; }
      var dm = /^DB\s+(.+)$/i.exec(ln);
      if (dm && cur) {
        var vals = dm[1].split(',').map(parseByte);
        if (vals.some(function (v) { return v === null; })) { cur = null; continue; }
        cur.rows = cur.rows.concat(vals);
      } else flush();
    }
    flush(); return out;
  }
  // pixel grids <-> rows (bit 7 = leftmost column)
  function rowsToBits(rows) { var b = []; rows.forEach(function (r) { for (var c = 0; c < 8; c++) b.push((r >> (7 - c)) & 1); }); return b; }
  function bitsToRows(bits) { var rows = []; for (var y = 0; y * 8 < bits.length; y++) { var v = 0; for (var c = 0; c < 8; c++) v = (v << 1) | (bits[y * 8 + c] ? 1 : 0); rows.push(v); } return rows; }

  // ---- pure transforms on 8-bit rows -----------------------------------------------------------------------------
  function revByte(v) { var r = 0; for (var i = 0; i < 8; i++) r = (r << 1) | ((v >> i) & 1); return r; }
  function flipH(rows) { return rows.map(revByte); }
  function flipV(rows) { return rows.slice().reverse(); }
  function invert(rows) { return rows.map(function (r) { return (~r) & 255; }); }
  // dx > 0 moves pixels RIGHT: a byte rotated right by dx
  function shiftX(rows, dx) { var k = ((dx % 8) + 8) % 8; return rows.map(function (r) { return k === 0 ? r : (((r >> k) | (r << (8 - k))) & 255); }); }
  function shiftY(rows, dy) { var n = rows.length; return rows.map(function (_, y) { return rows[((y - dy) % n + n) % n]; }); }

  // ---- CHIP-8: a 64x32 picture as a program ----------------------------------------------------------------------
  function screenToChip8(px) {
    var W = 64, H = 32, bands = [[0, 15], [15, 15], [30, 2]], code = [], data = [], chunks = 0, bytes = 0;
    for (var cx = 0; cx < 8; cx++) bands.forEach(function (bd, bi) {
      var rows = [], y;
      for (y = 0; y < bd[1]; y++) { var v = 0; for (var c = 0; c < 8; c++) v = (v << 1) | (px[(bd[0] + y) * W + cx * 8 + c] ? 1 : 0); rows.push(v); }
      var lead = 0; while (lead < rows.length && rows[lead] === 0) lead++;
      if (lead === rows.length) return;
      var last = rows.length - 1; while (rows[last] === 0) last--;
      var use = rows.slice(lead, last + 1), name = 'c' + cx + 'b' + bi;
      code.push('  LD I, ' + name, '  LD V0, ' + (cx * 8), '  LD V1, ' + (bd[0] + lead), '  DRW V0, V1, ' + use.length);
      data.push(spriteToDB(name, use)); chunks++; bytes += use.length;
    });
    var src = ['; painted 64x32 screen (' + chunks + ' chunks, ' + bytes + ' data bytes)', '  CLS'].concat(code, ['done:', '  JP done'], data).join('\n');
    return { src: src, chunks: chunks, dataBytes: bytes };
  }

  // ---- VM8: a 16x16 picture as a program --------------------------------------------------------------------------
  function pictureToVM8(px) {
    var W = 16, lines = ['; painted 16x16 picture', '  cls'], instrs = 1, lit = 0, y, x;
    for (y = 0; y < 16; y++) {
      var xs = []; for (x = 0; x < W; x++) if (px[y * W + x]) xs.push(x);
      if (!xs.length) continue;
      lines.push('  ldi v1, ' + y); instrs++;
      xs.forEach(function (xx) { lines.push('  ldi v0, ' + xx, '  plot v0, v1'); instrs += 2; lit++; });
    }
    lines.push('  frame', '  hlt'); instrs += 2;
    var bytes = instrs * 2;
    return { src: lines.join('\n') + '\n', bytes: bytes, pixels: lit, fits: bytes <= VM8_ROM, max: VM8_ROM,
      maxPixels: Math.floor((VM8_ROM - 2 * 4) / 4) };
  }

  return { MAX_ROWS: MAX_ROWS, VM8_ROM: VM8_ROM, spriteToDB: spriteToDB, parseSprites: parseSprites, rowsToBits: rowsToBits, bitsToRows: bitsToRows,
    flipH: flipH, flipV: flipV, invert: invert, shiftX: shiftX, shiftY: shiftY, screenToChip8: screenToChip8, pictureToVM8: pictureToVM8, cleanName: cleanName };
});
