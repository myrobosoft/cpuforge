// Draws every app icon from one design (run after changing it: node tools/make-icons.js).
// Android crops adaptive icons to the middle of a 108dp canvas, so the Android
// foreground is drawn smaller, on its own transparent layer.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const A = path.join(__dirname, '..', 'assets'), RES = path.join(A, 'android-res');
const TOP = '#4c5fe0', BOTTOM = '#1d2470';
const ART = '<g stroke="#ffd166" stroke-width="28" stroke-linecap="round">' +
  [196, 256, 316].map(v => `<path d="M${v} 130V92M${v} 382v38M130 ${v}H92M382 ${v}h38"/>`).join('') + '</g>' +
  '<rect x="130" y="130" width="252" height="252" rx="40" fill="#f4f7ff"/>' +
  '<path d="M196 190h60a66 66 0 0 1 0 132h-60z" fill="#232b7a"/>' +
  '<g stroke="#232b7a" stroke-width="18" stroke-linecap="round"><path d="M196 224h-30M196 288h-30M322 256h28"/></g>';
const ANDROID_SCALE = 0.78;
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${body}</svg>`;
const BG = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${TOP}"/><stop offset="1" stop-color="${BOTTOM}"/></linearGradient></defs>`;
const full = svg(BG + '<rect width="512" height="512" fill="url(#g)"/>' + ART);
const fore = svg(`<g transform="translate(256 256) scale(${ANDROID_SCALE}) translate(-256 -256)">${ART}</g>`);
// Android before 8 shows this picture as it is, so it has its own rounded corners
const legacy = svg(BG + '<rect x="24" y="24" width="464" height="464" rx="100" fill="url(#g)"/>' + ART);

(async () => {
  const browser = await chromium.launch(), page = await browser.newPage();
  async function png(markup, size, file) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${markup}`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await page.screenshot({ path: file, omitBackground: true });
  }
  fs.writeFileSync(path.join(A, 'icon.svg'), full + '\n');
  for (const [name, size] of [['icon-192', 192], ['icon-512', 512], ['icon-maskable-512', 512]]) await png(full, size, path.join(A, name + '.png'));
  for (const [density, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
    const dir = path.join(RES, 'mipmap-' + density);
    await png(legacy, 48 * k, path.join(dir, 'ic_launcher.png'));
    await png(legacy, 48 * k, path.join(dir, 'ic_launcher_round.png'));
    await png(fore, 108 * k, path.join(dir, 'ic_launcher_foreground.png'));
  }
  const xml = (file, text) => { fs.mkdirSync(path.dirname(path.join(RES, file)), { recursive: true }); fs.writeFileSync(path.join(RES, file), '<?xml version="1.0" encoding="utf-8"?>\n' + text); };
  xml('drawable/cf_icon_bg.xml', `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">\n  <gradient android:angle="315" android:startColor="${TOP}" android:endColor="${BOTTOM}"/>\n</shape>\n`);
  const adaptive = '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n  <background android:drawable="@drawable/cf_icon_bg"/>\n  <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n';
  xml('mipmap-anydpi-v26/ic_launcher.xml', adaptive);
  xml('mipmap-anydpi-v26/ic_launcher_round.xml', adaptive);
  await browser.close();
})();
