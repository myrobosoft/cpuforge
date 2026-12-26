'use strict';
// Builds the light (cream) theme from style.css: every rule that uses a hex colour gets a converted copy under
// html[data-theme="light"], so new dark rules get a light version without hand-writing one. Rules after the
// "@no-light" marker (screens that look the same in both themes, e.g. the breadboard) are left alone.
function hsl(hex) {
  let h = hex.slice(1), a = '';
  if (h.length === 3 || h.length === 4) h = h.split('').map((c) => c + c).join('');
  if (h.length === 8) { a = h.slice(6); h = h.slice(0, 6); }
  const r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
  let H = 0;
  if (d) H = 60 * (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4);
  return { h: H, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0, l: l, a: a };
}
function hex(h, s, l, a) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  const t = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + t.map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('') + a;
}
function light(color) {
  const c = hsl(color);
  if (c.s > 0.55 && c.l > 0.4 && c.l < 0.86) return hex(c.h, Math.min(c.s, 0.85), 0.34, c.a); // accents: darker, readable on cream
  const L = Math.max(0.1, Math.min(0.97, 1.02 - c.l * 0.92));
  if (c.s > 0.3 && c.l < 0.3 && (c.h < 180 || c.h > 260)) return hex(c.h, 0.6, Math.max(0.86, L - 0.02), c.a); // tinted boxes (warning, error, ok)
  if (L > 0.6) return hex(40, 0.45, L, c.a); // surfaces and lines: warm cream
  return hex(220, 0.22, L, c.a);             // text: cool ink
}
// each world's accent, dark enough for 4.5:1 text on every cream surface (the automatic conversion was not)
const WORLDS = [['hw', '#0a6480'], ['sw', '#350da0'], ['ctl', '#854d08'], ['mk', '#146a1b']]
  .map(([w, c]) => `\nhtml[data-theme="light"] body[data-world=${w}] { --accent: ${c}; }`).join('');

const ROOT_VARS = `html[data-theme="light"] { color-scheme: light;
  --bg: #f7f1e6; --panel: #fffaf0; --panel2: #f3ebdb; --line: #d8ccb4; --text: #22293a; --dim: #4f586a;
  --accent: #0b6e8f; --accent2: #256b2d; --warn: #7a4e00; --bad: #b4232a; --good: #1f7a34;
  --wire0: #8a93a5; --wire1: #0b84b0; --led: #e11d48; --f-op: #7b3fa8; --f-rd: #0b6e8f; --f-rs: #2c7a35; --f-imm: #8a5a00; }
`;
function parse(css) { // -> [{ sel, body }] or [{ at, rules }]
  const out = []; let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i); if (open < 0) break;
    const head = css.slice(i, open).trim(); let depth = 1, j = open + 1;
    for (; j < css.length && depth; j++) { if (css[j] === '{') depth++; else if (css[j] === '}') depth--; }
    const body = css.slice(open + 1, j - 1);
    if (/^@(media|supports)/.test(head)) out.push({ at: head, rules: parse(body) });
    else if (!head.startsWith('@')) out.push({ sel: head, body: body });
    i = j;
  }
  return out;
}
function prefix(sel) {
  return sel.split(/,(?![^(]*\))/).map((s) => {
    s = s.trim();
    if (s === ':root' || s === 'html') return 'html[data-theme="light"]';
    if (/^html(?=[.\[: ])/.test(s)) return s.replace(/^html/, 'html[data-theme="light"]');
    return 'html[data-theme="light"] ' + s;
  }).join(', ');
}
function convert(rules) {
  return rules.map((r) => {
    if (r.at) { const inner = convert(r.rules); return inner ? r.at + ' {\n' + inner + '}\n' : ''; }
    if (r.sel === ':root') return '';
    const decls = r.body.split(';').filter((d) => /#[0-9a-fA-F]{3,8}\b/.test(d))
      .map((d) => d.trim().replace(/#[0-9a-fA-F]{3,8}\b/g, light));
    return decls.length ? prefix(r.sel) + ' { ' + decls.join('; ') + '; }\n' : '';
  }).join('');
}
function build(css) {
  const clean = css.split('/* @no-light */')[0].replace(/\/\*[\s\S]*?\*\//g, '');
  return ROOT_VARS + convert(parse(clean)) + WORLDS;
}
module.exports = { build, light, hsl };
