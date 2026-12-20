'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = require('../tools/release-notes.js');
const README = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));

test('release notes for the current version come from the README and list the right file names', () => {
  const n = R.notes('v' + pkg.version, README), v = pkg.version;
  assert.ok(!/No detailed notes/.test(n), 'the README has a section for the current version (' + v + ')');
  for (const f of ['CPU-Forge-v' + v + '.html', 'CPU-Forge-v' + v + '-debug.apk', 'cpuforge-v' + v + '-source.zip']) assert.ok(n.includes(f), f);
  assert.ok(n.includes('Apache-2.0') && n.includes('myrobosoft.github.io/cpuforge'), 'licence and the online link');
});

test('every version section of the README turns into non-empty notes, with and without the v', () => {
  const s = R.sections(README); assert.ok(s.length >= 8, 'sections found: ' + s.length);
  for (const x of s) {
    assert.ok(x.body.length > 20, 'v' + x.version + ' has a body');
    assert.strictEqual(R.notes('v' + x.version, README), R.notes(x.version, README), 'the v prefix is optional');
    assert.ok(!/No detailed notes/.test(R.notes('v' + x.version, README)), 'v' + x.version);
  }
});

test('a version without a README section still gets usable notes (no crash, no empty body)', () => {
  const n = R.notes('v9.9.9', README);
  assert.ok(/No detailed notes/.test(n) && /### Download/.test(n) && n.includes('CPU-Forge-v9.9.9.html'));
  assert.doesNotThrow(() => R.notes('', README));
});

test('two-part headings (### v2.57 ...) count as x.y.0; sections stop at the next heading', () => {
  const md = '## A\n### v1.2 first\nbody one\n\n### v1.2.1\nbody two\n## Other\nnot part of it\n';
  const s = R.sections(md);
  assert.deepStrictEqual(s.map(x => [x.version, x.title, x.body]), [['1.2.0', 'first', 'body one'], ['1.2.1', '', 'body two']]);
});

test('the changelog is newest first, keeps the old history once, and is stable when generated twice', () => {
  const old = '# Changelog\n\nGenerated from the git history; newest first.\n\n- old line A\n- old line B\n';
  const a = R.changelog(README, old), b = R.changelog(README, a);
  assert.strictEqual(a, b, 'idempotent');
  assert.strictEqual((a.match(/## Earlier history/g) || []).length, 1);
  assert.ok(a.includes('- old line A') && a.includes('- old line B'));
  const vs = [...a.matchAll(/^## v(\d+\.\d+\.\d+)/gm)].map(m => m[1]);
  for (let i = 1; i < vs.length; i++) assert.ok(R.cmp(vs[i - 1], vs[i]) > 0, 'descending: ' + vs[i - 1] + ' before ' + vs[i]);
  assert.ok(fs.readFileSync(path.join(__dirname, '..', 'CHANGELOG.md'), 'utf8').includes('## v' + pkg.version), 'CHANGELOG.md is up to date (run: node tools/release-notes.js --changelog > CHANGELOG.md)');
});

test('the workflows use the notes tool, attach the source zip, and version the APK name', () => {
  const rel = fs.readFileSync(path.join(__dirname, '..', '.github/workflows/release.yml'), 'utf8');
  const apk = fs.readFileSync(path.join(__dirname, '..', '.github/workflows/android.yml'), 'utf8');
  assert.ok(/release-notes\.js/.test(rel) && /body_path/.test(rel) && /cpuforge-\*-source\.zip/.test(rel) && /workflow_dispatch/.test(rel));
  assert.ok(/CPU-Forge-\$\{GITHUB_REF_NAME\}-debug\.apk/.test(apk) && !/files: "android-wrapper/.test(apk), 'the APK is attached under a versioned name');
});
