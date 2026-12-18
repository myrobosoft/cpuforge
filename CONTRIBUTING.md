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
