'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const L = require('../tools/light-theme.js');
const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'style.css'), 'utf8');
const lum = (h) => { const f = (i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(1) + 0.7152 * f(3) + 0.0722 * f(5); };
const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

test('light theme: every text colour variable is readable on the cream surfaces', () => {
  const root = L.build(css).split('}')[0], v = {};
  root.replace(/--([\w-]+):\s*(#[0-9a-f]{6})/g, (m, k, c) => { v[k] = c; });
  for (const fg of ['text', 'dim', 'accent', 'accent2', 'warn', 'bad', 'good']) for (const bg of ['bg', 'panel', 'panel2']) assert.ok(ratio(v[fg], v[bg]) >= 4, fg + ' on ' + bg + ' ' + ratio(v[fg], v[bg]).toFixed(2));
});

test('light theme: rules stay scoped, the breadboard section is not converted, braces balance', () => {
  const out = L.build(css);
  assert.equal(out.split('{').length, out.split('}').length);
  assert.ok(!/bread/.test(out));
  for (const line of out.split('\n')) if (/\{.*\}/.test(line)) assert.ok(line.startsWith('html[data-theme="light"]'), line);
});

test('light theme: dark surfaces become light, light text becomes dark', () => {
  assert.ok(lum(L.light('#101722')) > 0.6);
  assert.ok(lum(L.light('#dbe4f0')) < 0.15);
});
