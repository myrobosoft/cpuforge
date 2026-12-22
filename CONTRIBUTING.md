# مشارکت در کارگاه پردازنده / Contributing to CPU Forge

بازی یک فایل HTML تک‌فایلی است که از `src/*.js` ساخته می‌شود. هیچ وابستگی زمان‌اجرا ندارد.
The game is one self-contained HTML file built from `src/*.js`. It has no runtime dependencies.

## اجرا و تست / Build and test
```bash
node build.js        # writes dist/index.html (+ PWA files)
npm test             # unit tests (node:test)
node tests/ui/robot.js   # one browser test (needs Playwright + Chromium)
```
باز کردن `dist/index.html` در مرورگر کافی است؛ سروری لازم نیست. / Just open `dist/index.html` in a browser; no server needed.

## قواعدی که این پروژه رعایت می‌کند / House rules
- **هر رشتهٔ رابط دو زبانه است** (فارسی و انگلیسی) و تست‌ها آن را می‌سنجند. / Every UI string has Persian and English text; tests check it.
- **منطق بدون DOM** در فایل‌های جدا (مثلاً `robot.js`, `cc.js`) است و رابط در `ui_*.js`. هر منطق تازه تست واحد می‌خواهد. / Logic is DOM-free and unit-tested; UI lives in `ui_*.js`.
- **مأموریت یا داور تازه با مرجع و اوراکل مستقل می‌آید**: یک برنامهٔ مرجع که سه ستاره می‌گیرد و برنامه‌های غلطی که رد می‌شوند. / A new mission or judge comes with a reference that earns 3 stars and wrong programs that fail.
- فایل‌های ساخته‌شده (`dist/`, `CPU-Forge.html`) را کامیت نکن. / Do not commit built files.
- نسخه را در `package.json` بالا ببر و خط تازه‌ای به `ROADMAP.md` اضافه کن. / Bump the version in `package.json` and add a line to `ROADMAP.md`.

## گزارش مشکل / Reporting
از تب Issues استفاده کن و قالب را پر کن؛ نسخه را از منوی ⚙ ← «درباره» بردار. / Use Issues and fill the template; the version is in ⚙ → About.

## Releasing / انتشار نسخه

1. Bump `version` in `package.json`, add a `### vX.Y.Z — title` section to `README.md`, then `node tools/release-notes.js --changelog > CHANGELOG.md` (a test fails if `CHANGELOG.md` is behind).
2. `npm test`, commit, push to `main`.
3. Check `git log --oneline -1` is the commit you mean, then `git tag vX.Y.Z && git push origin vX.Y.Z`. The tag builds the release: notes from the README section, the one-file game, the source zip and the APK.
4. To fix the page of an old tag: Actions → "Release (web file)" → Run workflow → type the tag.

۱. نسخه را در `package.json` بالا ببر، بخش `### vX.Y.Z` را به `README.md` اضافه کن و `CHANGELOG.md` را با دستور بالا بساز. ۲. تست بگیر و روی `main` push کن. ۳. اول مطمئن شو `git log --oneline -1` همان کامیت مورد نظر است، بعد تگ را بزن و push کن. ۴. برای اصلاح صفحهٔ ریلیز یک تگ قدیمی، از Actions همان workflow را دستی با نام تگ اجرا کن.

## UI tests and language / تست‌های رابط و زبان
The game starts in English; the UI tests were written against the Persian text, so they open it as `dist/index.html?lang=fa` (`?tab=…` can follow: `?lang=fa&tab=logic`). A new UI test should do the same unless it is about English.

بازی با انگلیسی شروع می‌شود؛ تست‌های رابط برای متن فارسی نوشته شده‌اند و بازی را با `dist/index.html?lang=fa` باز می‌کنند (بعدش می‌شود `?lang=fa&tab=logic` نوشت). تست رابط تازه هم باید همین کار را بکند، مگر دربارهٔ انگلیسی باشد.

