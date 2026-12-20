#!/usr/bin/env node
'use strict';
/*
 * release-notes.js — builds the text of a GitHub Release from the README's version sections.
 *   node tools/release-notes.js v2.62.0            -> release notes (markdown) on stdout
 *   node tools/release-notes.js --changelog        -> a CHANGELOG.md (every version, newest first)
 * README.md is read from the current directory (override with README=path). No dependencies.
 * Exported for the unit test.
 */
const fs = require('fs'), path = require('path');
const REPO = 'myrobosoft/cpuforge';

function norm(v) { return String(v || '').replace(/^v/i, '').trim(); }
function vkey(v) { return norm(v).split('.').map(function (x) { return parseInt(x, 10) || 0; }); }
function cmp(a, b) { const x = vkey(a), y = vkey(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; }

// every "### v1.2.3 — title" section of the README: { version, title, body }
function sections(readme) {
  const out = [], lines = String(readme).split('\n'); let cur = null;
  for (let i = 0; i < lines.length; i++) {
    const m = /^###\s+v(\d+\.\d+(?:\.\d+)?)\s*(?:[—–-]\s*)?(.*)$/.exec(lines[i]);
    if (m) { if (cur) out.push(cur); cur = { version: m[1].split('.').length === 2 ? m[1] + '.0' : m[1], title: (m[2] || '').trim(), body: [] }; continue; }
    if (cur && /^#{1,3}\s/.test(lines[i])) { out.push(cur); cur = null; continue; }
    if (cur) cur.body.push(lines[i]);
  }
  if (cur) out.push(cur);
  out.forEach(function (s) { s.body = s.body.join('\n').trim(); });
  return out;
}

function notes(tag, readme) {
  const v = norm(tag), all = sections(readme).filter(function (s) { return s.version === v; });
  const head = all.length && all[0].title ? 'CPU Forge ' + v + ' — ' + all[0].title : 'CPU Forge ' + v;
  const body = all.length ? all.map(function (s) { return (all.length > 1 && s.title ? '**' + s.title + '**\n\n' : '') + s.body; }).join('\n\n') : '_No detailed notes were written for this version. See the full changelog link below._';
  return [
    '## ' + head, '', body, '',
    '### Download', '',
    '| File | What it is |', '| --- | --- |',
    '| `CPU-Forge-v' + v + '.html` | The whole game in one file. Open it in any browser; it works offline. |',
    '| `CPU-Forge-v' + v + '-debug.apk` | Android build (debug-signed). Allow "install unknown apps" to install it. |',
    '| `cpuforge-v' + v + '-source.zip` | The source code of this version. |', '',
    'Play online: https://myrobosoft.github.io/cpuforge/', '',
    'فایل HTML را در هر مرورگری باز کن؛ بدون اینترنت هم کار می‌کند. APK یک نسخهٔ آزمایشی (debug) است.', '',
    'Licensed under Apache-2.0. Changes since the previous release: see "Full Changelog" below.', ''
  ].join('\n');
}

var HISTORY = '## Earlier history';
// `old` is the current CHANGELOG.md: the part under the HISTORY marker (or, the first time, the whole old file) is kept as is
function changelog(readme, old) {
  const all = sections(readme).sort(function (a, b) { return cmp(b.version, a.version); });
  const parts = ['# Changelog', '', 'Version sections are generated from README.md (`node tools/release-notes.js --changelog > CHANGELOG.md`); newest first.', ''];
  all.forEach(function (s) { parts.push('## v' + s.version + (s.title ? ' — ' + s.title : ''), '', s.body, ''); });
  if (old) {
    const at = old.indexOf(HISTORY);
    const keep = at >= 0 ? old.slice(at + HISTORY.length).trim() : old.replace(/^# Changelog\s*/, '').trim();
    parts.push(HISTORY, '', keep, '');
  }
  return parts.join('\n');
}

module.exports = { sections: sections, notes: notes, changelog: changelog, norm: norm, cmp: cmp, REPO: REPO };

if (require.main === module) {
  const readme = fs.readFileSync(process.env.README || path.join(process.cwd(), 'README.md'), 'utf8');
  const arg = process.argv[2];
  if (!arg) { process.stderr.write('usage: release-notes.js vX.Y.Z | --changelog\n'); process.exit(2); }
  const oldCl = (function () { try { return fs.readFileSync(path.join(process.cwd(), 'CHANGELOG.md'), 'utf8'); } catch (e) { return ''; } })();
  process.stdout.write(arg === '--changelog' ? changelog(readme, oldCl) : notes(arg, readme));
}
