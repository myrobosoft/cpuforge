'use strict';
// Android only treats an APK as an update when its versionCode is higher; Capacitor leaves it at 1 (so every release looked identical).
const test = require('node:test'), assert = require('node:assert'), A = require('../tools/android-version.js');
const GRADLE = `android {
    defaultConfig {
        applicationId "app.cpuforge.game"
        minSdkVersion rootProject.ext.minSdkVersion
        targetSdkVersion rootProject.ext.targetSdkVersion
        versionCode 1
        versionName "1.0"
        testInstrumentationRunner "androidx.test.runner.AndroidJUnitRunner"
    }
}`;
test('versionCode is major*10000 + minor*100 + patch, so it grows with every release', () => {
  assert.strictEqual(A.code('2.72.0'), 27200); assert.strictEqual(A.code('2.72.1'), 27201); assert.strictEqual(A.code('2.9.5'), 20905);
  const order = ['2.9.5', '2.69.1', '2.70.0', '2.72.0', '3.0.0'].map(A.code); assert.deepStrictEqual(order, order.slice().sort((a, b) => a - b));
  assert.ok(A.code('2.72.0') > 1, 'above the 1 every earlier APK had');
});
test('it refuses versions it cannot number instead of making up a code', () => {
  assert.throws(() => A.code('nonsense')); assert.throws(() => A.code('2.100.0')); assert.throws(() => A.code('2.1.100'));
});
test('patch() changes exactly the two lines of a Capacitor build.gradle and nothing else', () => {
  const out = A.patch(GRADLE, '2.72.0');
  assert.ok(/versionCode 27200\n/.test(out) && /versionName "2.72.0"\n/.test(out));
  assert.strictEqual(out.replace(/versionCode 27200/, 'versionCode 1').replace(/versionName "2.72.0"/, 'versionName "1.0"'), GRADLE);
  assert.throws(() => A.patch('android { }', '2.72.0'), /no versionCode/);
});
test('the current package.json version produces a valid code', () => { assert.ok(A.code(require('../package.json').version) > 27000); });
