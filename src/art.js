/*
 * art.js — small pictures of real hardware (SVG strings). No DOM, no game logic: they only show state.
 * Colours are fixed on purpose: a chip or a board looks the same in the dark and the light theme.
 */
(function (root) {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function svg(cls, vb, body, extra) { return '<svg class="art ' + cls + '" viewBox="' + vb + '" aria-hidden="true" focusable="false"' + (extra || '') + '>' + body + '</svg>'; }

  // ---------------------------------------------------------------- PLC outputs: what kind of machine part is "Q0 Motor"?
  function deviceKind(label) {
    var s = String(label).replace(/^\S+\s+/, '').toLowerCase();
    if (/motor|forward|reverse|pump|conveyor|fan/.test(s)) return 'motor';
    if (/alarm|beacon|siren/.test(s)) return 'beacon';
    if (/red|yellow|green|lamp|light/.test(s)) return 'lamp';
    if (/valve/.test(s)) return 'valve';
    if (/gate|door/.test(s)) return 'gate';
    if (/press/.test(s)) return 'press';
    if (/^(up|down)$/.test(s)) return s;
    return 'lamp';
  }
  var LAMP = { red: '#ff3b4d', yellow: '#ffcc22', green: '#2fd46a' };
  function device(label, on) {
    var k = deviceKind(label), lit = on ? ' on' : '', c = LAMP[(String(label).toLowerCase().match(/red|yellow|green/) || [])[0]] || '#ffb020', b;
    if (k === 'motor') b = '<circle cx="20" cy="20" r="17" fill="#2b3240" stroke="#8b96a8" stroke-width="3"/><g class="spin' + lit + '"><path d="M20 20C14 8 26 4 26 10C26 15 22 17 20 20C32 14 36 26 30 26C25 26 23 22 20 20C26 32 14 36 14 30C14 25 18 23 20 20C8 26 4 14 10 14C15 14 17 18 20 20Z" fill="' + (on ? '#4cc9f0' : '#6b7486') + '"/></g><circle cx="20" cy="20" r="3.5" fill="#e6ebf2"/>';
    else if (k === 'beacon') b = '<rect x="9" y="30" width="22" height="7" rx="2" fill="#4b5566"/><path class="flash' + lit + '" d="M11 30V20a9 9 0 0 1 18 0v10Z" fill="' + (on ? '#ff4d3d' : '#5a2a2a') + '"/>' + (on ? '<path class="flash on" d="M20 6V1M8 11L4 8M32 11l4-3" stroke="#ff8a3d" stroke-width="2.5" stroke-linecap="round"/>' : '');
    else if (k === 'lamp') b = '<circle cx="20" cy="17" r="12" fill="' + (on ? c : '#39404d') + '" stroke="#8b96a8" stroke-width="1.5"' + (on ? ' style="filter:drop-shadow(0 0 7px ' + c + ')"' : '') + '/><ellipse cx="16" cy="13" rx="3.5" ry="2.5" fill="#fff" opacity=".55"/><rect x="14" y="29" width="12" height="8" rx="2" fill="#8b96a8"/>';
    else if (k === 'valve') b = '<path d="M4 26L20 20 4 14ZM36 26L20 20 36 14Z" fill="' + (on ? '#2f9fd4' : '#6b7486') + '"/><path d="M20 20V8M13 8h14" stroke="#c9d1dc" stroke-width="3" stroke-linecap="round"/>';
    else if (k === 'gate') b = '<rect x="5" y="14" width="5" height="23" fill="#8b96a8"/><rect class="arm' + lit + '" x="8" y="16" width="29" height="5" rx="2" fill="#ffcc22"/>';
    else if (k === 'press') b = '<path d="M6 36h28M8 36V5h24v31" fill="none" stroke="#8b96a8" stroke-width="3"/><g class="ram' + lit + '"><rect x="17" y="6" width="6" height="12" fill="#c9d1dc"/><rect x="11" y="17" width="18" height="6" rx="1" fill="' + (on ? '#ff8a3d' : '#6b7486') + '"/></g>';
    else b = '<circle cx="20" cy="20" r="17" fill="#2b3240" stroke="#8b96a8" stroke-width="2"/><path d="' + (k === 'up' ? 'M20 9L31 25H9Z' : 'M20 31L9 15h22Z') + '" fill="' + (on ? '#2fd46a' : '#6b7486') + '"/>';
    return svg('dev dev-' + k + lit, '0 0 40 40', b);
  }

  // ---------------------------------------------------------------- AVR / ARM: the chip with its input switches and output LEDs
  function bits(v) { var a = [], i; for (i = 7; i >= 0; i--) a.push(v == null ? 0 : (v >>> i) & 1); return a; }
  function chip(o) { // { arch, inName, outName, inV, outV, running }
    var avr = o.arch === 'avr', s = '<rect x="0" y="0" width="360" height="150" rx="10" fill="#14532d"/><path d="M20 22h60v40M340 128h-60V90M20 128h90" stroke="#1f7a45" stroke-width="3" fill="none"/>', i, x, y;
    if (avr) { // DIP package
      for (i = 0; i < 10; i++) s += '<rect x="' + (118 + i * 13) + '" y="42" width="6" height="12" fill="#c8ced6"/><rect x="' + (118 + i * 13) + '" y="96" width="6" height="12" fill="#c8ced6"/>';
      s += '<rect x="110" y="52" width="140" height="46" rx="3" fill="#1c1f26"/><circle cx="110" cy="75" r="7" fill="#14532d"/><text x="180" y="72" class="ct">ATmega328P</text><text x="180" y="88" class="cs">AVR · 8-bit</text>';
    } else { // square flat package
      for (i = 0; i < 7; i++) s += '<rect x="' + (143 + i * 12) + '" y="28" width="5" height="12" fill="#c8ced6"/><rect x="' + (143 + i * 12) + '" y="110" width="5" height="12" fill="#c8ced6"/><rect x="126" y="' + (47 + i * 9) + '" width="12" height="4" fill="#c8ced6"/><rect x="222" y="' + (47 + i * 9) + '" width="12" height="4" fill="#c8ced6"/>';
      s += '<rect x="136" y="38" width="88" height="74" rx="4" fill="#1c1f26"/><circle cx="146" cy="48" r="3" fill="#8b96a8"/><text x="180" y="76" class="ct">ARM</text><text x="180" y="94" class="cs">32-bit</text>';
    }
    s += '<circle cx="336" cy="18" r="6" fill="' + (o.running ? '#2fd46a' : '#38443c') + '"/>';
    var ib = bits(o.inV), ob = bits(o.outV);
    for (i = 0; i < 8; i++) { // switches (left column pairs) and LEDs (right)
      x = 14 + (i % 4) * 22; y = i < 4 ? 40 : 84;
      s += '<rect x="' + x + '" y="' + y + '" width="14" height="26" rx="3" fill="#20242c"/><rect x="' + (x + 2) + '" y="' + (ib[i] ? y + 2 : y + 14) + '" width="10" height="10" rx="2" fill="' + (ib[i] ? '#ff8a3d' : '#c9d1dc') + '"/>';
      x = 266 + (i % 4) * 22;
      s += '<circle cx="' + (x + 7) + '" cy="' + (y + 13) + '" r="8" data-led="' + ob[i] + '" fill="' + (ob[i] ? '#ff2d55' : '#4a2530') + '"' + (ob[i] ? ' style="filter:drop-shadow(0 0 6px #ff2d55)"' : '') + '/>';
    }
    s += '<text x="55" y="28" class="cs">' + esc(o.inName) + ' = ' + (o.inV == null ? '—' : o.inV) + '</text><text x="305" y="138" class="cs">' + esc(o.outName) + ' = ' + (o.outV == null ? '—' : o.outV) + '</text>';
    return svg('chipboard', '0 0 360 150', s, ' data-art-chip="' + o.arch + '" data-art-out="' + (o.outV == null ? '' : o.outV) + '"');
  }

  // ---------------------------------------------------------------- the computer you are buying, as a motherboard
  function board(o) { // { sel:{mem,display,speaker,psu,clock,soft}, names:{...}, ok }
    var q = o.sel, n = o.names, s = '<rect width="420" height="230" rx="12" fill="#14532d"/><g stroke="#2a8a52" stroke-width="3" fill="none"><path d="M150 100H112M262 90h38M206 140v32h-60M262 130h24v40h20M90 178v-38h60"/></g>';
    function hole(x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="5" fill="#d9b44a"/><circle cx="' + x + '" cy="' + y + '" r="2" fill="#0b2a17"/>'; }
    s += hole(14, 14) + hole(406, 14) + hole(14, 216) + hole(406, 216);
    function label(x, y, t) { return '<text x="' + x + '" y="' + y + '" class="cs">' + esc(t) + '</text>'; }
    var i;
    for (i = 0; i < 8; i++) s += '<rect x="' + (162 + i * 12) + '" y="58" width="5" height="86" fill="#c8ced6"/>';
    s += '<g data-art-part="cpu"><rect x="150" y="64" width="112" height="76" rx="6" fill="#1c1f26"/><text x="206" y="98" class="ct">CPU</text>' + label(206, 118, q.clock + ' % clock') + '</g>';
    // memory: on-chip is inside the CPU, SRAM one chip, DRAM a stick
    s += '<g data-art-part="mem:' + q.mem + '">';
    if (q.mem === 'onchip') s += '<rect x="158" y="68" width="40" height="14" rx="2" fill="#3b82f6"/>' + label(178, 79, 'RAM');
    else if (q.mem === 'sram') s += '<rect x="36" y="78" width="76" height="46" rx="3" fill="#23262d"/>' + label(74, 106, 'SRAM');
    else { s += '<rect x="24" y="70" width="96" height="58" rx="3" fill="#1f6f43" stroke="#d9b44a"/>'; for (i = 0; i < 4; i++) s += '<rect x="' + (30 + i * 22) + '" y="80" width="17" height="26" fill="#23262d"/>'; s += label(72, 122, 'DRAM'); }
    s += '</g><g data-art-part="display:' + q.display + '"><rect x="300" y="36" width="96" height="96" rx="6" fill="' + (q.display === 'epaper' ? '#e8e6dc' : '#0d0f14') + '"/>';
    for (i = 0; i < 64; i++) { var on = [18, 21, 34, 41, 44, 51, 52].indexOf(i) >= 0; s += '<rect x="' + (306 + (i % 8) * 11) + '" y="' + (42 + (i >> 3) * 11) + '" width="8" height="8" rx="1" fill="' + (q.display === 'epaper' ? (on ? '#23262d' : '#d6d3c6') : (on ? '#ff5a6e' : '#2a2f3a')) + '"/>'; }
    if (q.display !== 'ledbb' && q.display !== 'epaper') s += '<rect x="328" y="132" width="40" height="16" rx="2" fill="#23262d"/>';
    s += label(348, 164, n.display) + '</g>';
    s += '<g data-art-part="speaker:' + q.speaker + '">' + (q.speaker === 'none' ? '<circle cx="326" cy="192" r="20" fill="none" stroke="#2a8a52" stroke-dasharray="4 4" stroke-width="2"/>' : '<circle cx="326" cy="192" r="22" fill="#1c1f26" stroke="#8b96a8" stroke-width="2"/><circle cx="326" cy="192" r="6" fill="#0b0d10"/>') + '</g>';
    s += '<g data-art-part="psu:' + q.psu + '">';
    if (q.psu === 'coin') s += '<circle cx="90" cy="190" r="26" fill="#c8ced6" stroke="#8b96a8" stroke-width="3"/><text x="90" y="196" class="cd">+</text>';
    else if (q.psu === 'aaa') s += '<g fill="#d9772b"><rect x="44" y="168" width="94" height="20" rx="6"/><rect x="44" y="192" width="94" height="20" rx="6"/></g><rect x="138" y="173" width="6" height="10" fill="#c8ced6"/><rect x="38" y="197" width="6" height="10" fill="#c8ced6"/>' + label(91, 183, 'AAA') + label(91, 207, 'AAA');
    else s += '<rect x="22" y="174" width="70" height="34" rx="4" fill="#c8ced6"/><rect x="34" y="186" width="46" height="10" fill="#1c1f26"/>' + label(122, 196, 'USB 5V');
    s += '</g>' + '<circle cx="262" cy="30" r="8" fill="' + (o.ok ? '#2fd46a' : '#ff4d5e') + '" style="filter:drop-shadow(0 0 6px ' + (o.ok ? '#2fd46a' : '#ff4d5e') + ')"/>' + label(206, 34, o.ok ? 'PASS' : 'FAIL');
    return svg('mobo', '0 0 420 230', s, ' data-art-board="' + (o.ok ? 1 : 0) + '"');
  }

  var API = { device: device, deviceKind: deviceKind, chip: chip, board: board, bits: bits };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Art = API;
})(typeof window !== 'undefined' ? window : this);
