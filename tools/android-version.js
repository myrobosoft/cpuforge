#!/usr/bin/env node
'use strict';
// Android needs a growing integer (versionCode) to know that one APK is an update of another. Capacitor leaves it at 1,
// so every release looked like the same version. This derives it from package.json: 2.72.0 -> 27200 (major*10000 + minor*100 + patch).
// Usage: node tools/android-version.js [path/to/build.gradle]   (prints the numbers; with a path it also edits that file)
const fs = require('fs'), path = require('path');
function code(v) { const m = /^(\d+)\.(\d+)\.(\d+)/.exec(String(v)); if (!m) throw new Error('not a version: ' + v); const [a, b, c] = m.slice(1).map(Number); if (b > 99 || c > 99) throw new Error('minor and patch must stay below 100: ' + v); return a * 10000 + b * 100 + c; }
function patch(gradle, v) {
  const vc = code(v); let n = 0;
  const out = gradle.replace(/versionCode\s+\d+/, () => { n++; return 'versionCode ' + vc; }).replace(/versionName\s+"[^"]*"/, () => { n++; return 'versionName "' + v + '"'; });
  if (n !== 2) throw new Error('build.gradle has no versionCode / versionName line to change');
  return out;
}
module.exports = { code, patch };
if (require.main === module) {
  const v = require(path.join(__dirname, '..', 'package.json')).version, file = process.argv[2];
  if (file) fs.writeFileSync(file, patch(fs.readFileSync(file, 'utf8'), v));
  console.log('versionName ' + v + ' versionCode ' + code(v));
}
