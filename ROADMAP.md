# نقشه راه CPU Forge (کارگاه پردازنده)

این سند وضعیت واقعی پروژه و مراحل بعدی را می‌گوید. هر مرحله «معیار پذیرش» دارد: تا آن معیار خودکار نگذرد، مرحله تمام نشده است.

## ۰. نقشهٔ راه مرحله‌ای (بر پایهٔ تحلیل رقبا — دسامبر ۲۰۲۶)

مقایسه با Nand2Tetris، Turing Complete، Nand Game، TIS-100 / Shenzhen I/O و Digital نشان داد چه چیزی کم داریم. قاعده: هر مرحله با «معیار پذیرش» بسته می‌شود و تست خودکار دارد. وضعیت: ✅ انجام شد · 🔄 در حال کار · ⬜ نوبت بعد.

### فاز R1 — «مال خودت است» (کار کوچک، اثر بزرگ)
| # | کار | معیار پذیرش | وضعیت |
|---|---|---|---|
| R1.1 | دفترچهٔ فنی CPU (قابل چاپ، فارسی/انگلیسی) | جدول همهٔ دستورها با کد دودویی/هگز، قالب کلمه، چرخه، پرچم، هزینه/کلاک/توان؛ مثال کدشده با همان کدگذار واقعی؛ طراحی ناسالم صفحهٔ خطا بدهد؛ تست خودکار | ✅ |
| R1.2 | موج‌نگار (ثبات‌ها، پرچم‌ها، PC در هر چرخه؛ سیگنال‌های مدار منطقی) | نمودار زمانی قابل زوم و اشاره‌گر؛ خروجی از همان شبیه‌ساز قطعی؛ تست: مقدار نمونه‌ها با اجرای مستقیم برابر باشد | ✅ (CPU؛ موج‌نگار PLC و مدار منطقی بعداً) |
| R1.3 | معیار سه‌گانه + رکورد شخصی (چرخه، اندازه، گیت) و کد اشتراک‌پذیر رکورد | کنار هر مأموریت CPU سه عدد و بهترین شخصی؛ کد کوتاه که با وارد کردنش رکورد قابل مقایسه است؛ تست رفت‌وبرگشت کد | ✅ (روی مسابقه؛ مأموریت‌های CPU بعداً) |

### فاز R2 — «ابزار طراح»
| # | کار | معیار پذیرش | وضعیت |
|---|---|---|---|
| R2.1 | ساخت مدار از جدول درستی (کمینه‌سازی Quine-McCluskey) | جدول ورودی ← مدار گیت کمینه که روی همهٔ ردیف‌ها درست است؛ تا ۵ متغیر؛ تست روی جدول‌های تصادفی | ✅ |
| R2.2 | ویرایشگر ماشین حالت (FSM) → مدار با فلیپ‌فلاپ | حالت‌ها و گذارها را بکشی؛ مدار ترتیبی تولید و با رشتهٔ ورودی راستی‌آزمایی شود | ✅ |
| R2.3 | نوشتن آزمون (test bench) در آزمایشگاه منطق | کاربر ردیف‌های ورودی/انتظار بنویسد و مدار خودش را بسنجد | ✅ (تست‌بنچ آزاد + چهار مأموریت شکار باگ) |

### فاز R3 — «جامعه (آفلاین)»
| # | کار | معیار پذیرش | وضعیت |
|---|---|---|---|
| R3.1 | ویرایشگر چالش شخصی (تست‌ها + توضیح) و کد اشتراک | چالش را بسازی، به متن فشرده تبدیل کنی، دیگری وارد کند و داوری کار کند | ✅ |
| R3.2 | بستهٔ چالش‌های قابل بارگذاری (JSON) برای معلم/کلاس | فایل بسته با چند چالش وارد شود و در فهرست بیاید | ✅ (مسائل مسابقه؛ شامل بستهٔ نمونه) |
| — | جدول رتبه‌بندی آنلاین | نیازمند سرور؛ خارج از محدودهٔ یک فایل آفلاین. جایگزین: کدهای رکورد R1.3 | ❌ نمی‌سازیم |

### فاز R4 — «پشتهٔ کامل» (هم‌راستا با هدف اصلی: سیستم خودم، برنامهٔ خودم)
| # | کار | معیار پذیرش | وضعیت |
|---|---|---|---|
| R4.1 | زبان سطح‌بالای کوچک + کامپایلر به VM8 (و بعد CPU خودت) | برنامهٔ چندخطی با متغیر، if، while، تابع کامپایل شود و روی کنسول من خروجی مرجع را بدهد | ✅ (کامپایل به CPU خودت روی مسابقه؛ VM8 و تابع بعداً) |
| R4.2 | پروژهٔ «اسمبلر خودت را بنویس» | کاربر اسمبلر VM8 را به اسمبلی CPU خودش بنویسد و داوری با ROMهای مرجع کار کند | ✅ (A1–A5 در تب مسابقه؛ A5 دو گذر و پرش به جلو) |
| R4.3 | ALU از گیت‌ها و وصل کردن آن به طراحی CPU | بلوک ساخته‌شده در آزمایشگاه منطق جای ALU تنظیمی بنشیند و برنامه‌های مرجع پاس شوند | ✅ (CPU چهاربیتی؛ مأموریت B6) |
| R4.4 | صدا و تایمر برای کنسول (VM8) | دستور BEEP و تایمر فریم؛ تست روی جریان خروجی | ✅ (BEEP/TIME، بونوس جداگانه، G6 و G7) |
| R4.5 | مأموریت چندهسته‌ای به سبک TIS-100 | دو CPU با پیام‌رسانی؛ مأموریتی که با یک هسته کند است | ✅ (تب خوشه؛ مأموریت‌های C1–C3) |
| R4.6 | سازندهٔ «کامپیوتر کامل» (CPU + حافظه + نمایشگر + توان با بودجه) | کارت امتیاز: آیا بازی X با ۳۰ فریم در ثانیه و توان مجاز اجرا می‌شود | ✅ (تب «کامپیوتر من»؛ سناریوهای B1–B5) |

**ترتیب اجرا:** R1.1 → R1.2 → R1.3 → R2.1 → R3.1 → R4.1 → بقیه. بعد از هر مرحله: رگرسیون کامل (`npm test` و `npm run test:ui`)، ساخت، تحویل و به‌روزرسانی همین جدول.

**ثابت‌ها:** فقط محتوای اورجینال؛ تک‌فایل آفلاین؛ فارسی و انگلیسی؛ بدون سرور. هر ادعای «کار می‌کند» با تست خودکار یا اسکرین‌شات.

**هنوز فقط از دست کاربر برمی‌آید:** push به GitHub، فعال‌کردن Pages، بررسی CI و APK، تست روی گوشی واقعی، Safari و Firefox.

## ۰٫۵ نقشهٔ راه تجربهٔ بازیکن «G» (بر پایهٔ نگاه گیمر — دسامبر ۲۰۲۶)

یافتهٔ اصلی: برنامه الان «کلاس آموزشیِ عالی» است، نه «بازی». هستهٔ جذاب (CPU خودت را بساز و بازی روی آن اجرا کن) ته درخت است و ساعت اول آن را نشان نمی‌دهد. این فاز شکاف را می‌بندد. قاعدهٔ قبلی برقرار است: هر کار «معیار پذیرش» خودکار دارد.

| # | کار | معیار پذیرش | وضعیت |
|---|---|---|---|
| G1 | نقشهٔ راه راست‌گو + دکمهٔ بزرگ «ادامه» | عصرهای ۴ تا ۶ دیگر «در برنامه» نیستند و به تب‌های واقعی وصل‌اند؛ «ادامه» نخستین مأموریت قفل‌نشدهٔ بی‌ستاره را باز می‌کند و وقتی همه تمام شد، تب بعدیِ بی‌ستاره را پیشنهاد می‌دهد؛ تست رابط | ✅ |
| G2 | حس بازی (juice): انیمیشن، صدا، لرزش | حل‌شدن مأموریت انفجار ذرات و بنر ستاره دارد؛ صدای کلیک/موفقیت/شکست؛ دکمهٔ بی‌صدا که ذخیره می‌شود؛ `prefers-reduced-motion` رعایت می‌شود؛ در هر ۱۰ تب ماژول داوری پیاده شده | ✅ |
| G3 | تیزر مقصد از دقیقهٔ صفر | بالای نقشه یک بازی کوچک خودکار روی CPU آماده اجرا می‌شود با دکمهٔ «این را خودت می‌سازی» | ✅ |
| G4 | گروه‌بندی تب‌ها در چهار دنیا + نوار پایین موبایل | تب‌ها در «سخت‌افزار / نرم‌افزار / کنترل / ساخت» با زیرمنو؛ بدون اسکرول افقی روی iPhone 13 | ✅ |
| G5 | پروفایل، عنوان‌ها و دستاوردها | جمع ستارهٔ همهٔ تب‌ها، عنوان‌های سطح، حداقل ۱۲ دستاورد با شرط خودکار، ذخیره در سیو | ✅ ۶ عنوان، ۱۷ دستاورد، کارت پروفایل و اعلان دستاورد جدید |
| G6 | چالش روزانه (آفلاین، بذر از تاریخ) + رشتهٔ روزها | هر روز یک مسئلهٔ مسابقه با بذر تاریخ؛ همه با یک تاریخ همان مسئله را می‌بینند؛ تست قطعی بودن | ✅ ۱۱ مسئله در چرخش، رشتهٔ روز، دو دستاورد |
| G7 | یک‌دست‌سازی ستاره‌ها و مأموریت گرم‌کن | ۱ = حل، ۲ = مقاوم، ۳ = بهینه در همهٔ تب‌ها؛ مأموریتی بین L1 و L2 | ✅ مأموریت گرم‌کن L1b انجام شد؛ ستارهٔ منطق هنوز ۲‌تایی است (یک‌دست‌سازی کامل بعداً) |
| G8 | آزمون بازیکن واقعی | سه بازیکن تازه، ۱۰ دقیقه بدون راهنما؛ زمان تا اولین حل، نقطهٔ رها‌کردن و «بعدش کجا» ثبت و در این سند خلاصه شود | ⬜ (فقط از دست شما برمی‌آید) |

ترتیب: G1 → G2 → G3 → G4 → G7 → G5 → G6؛ G8 هر زمان.

## ۱. وضعیت فعلی (نسخه ۰.۵)

| بخش | وضعیت |
|---|---|
| عصر ۱: گیت‌های منطقی (۹ مأموریت: AND، XOR فقط با NAND، نیم‌جمع، تمام‌جمع، مولتی‌پلکسر، دیکودر، رأی اکثریت، مقایسه‌گر، توازن) | کار می‌کند |
| عصر ۲: حافظه و مدار ترتیبی (۵ مأموریت: لچ SR، فلیپ‌فلاپ T، شمارنده، ثبات شیفت، چراغ راهنما) | کار می‌کند |
| عصر ۳: طراحی CPU و برنامه‌نویسی (۱۰ مأموریت: جمع، شمارش، ضرب، فیبوناچی، بیشینه، مرتب‌سازی، عدد اول، چراغ راهنما با تأخیر، معکوس‌کردن با RAM کوچک، پونگ LED) | کار می‌کند |
| محیط آزاد (Sandbox) برای مدار منطقی و برای CPU | کار می‌کند |
| رابط فارسی/انگلیسی با RTL، ذخیره خودکار، خروجی/ورودی JSON | کار می‌کند |
| راهنمای داخل بازی: دکمه ❓، مرجع اسمبلی با مثال‌های قابل اجرا، واژه‌نامه، تور قدم‌به‌قدم برای هر آزمایشگاه، راهنمایی مرحله‌ای (اشاره ← دستور ساخت/راه‌حل کامل) برای هر ۲۴ مأموریت | کار می‌کند |
| درس 📘 کنار هر ۲۴ مأموریت: متن دوزبانه، دموی زنده، خودآزمایی | کار می‌کند |
| موبایل: چیدمان تک‌ستونی، زوم و جابه‌جایی بوم، سیم‌کشی لمسی | کار می‌کند (فقط روی شبیه‌ساز Chromium تست شده) |
| PWA (نصب روی گوشی، آفلاین) + گردش‌کار GitHub برای Pages و APK اندروید | PWA روی http محلی تست شد؛ گردش‌کارهای CI هنوز روی GitHub اجرا نشده‌اند |
| ۵ مأموریت عصر ۱٫۵ (جمع‌کنندهٔ ۴ بیتی، ثبات، شمارنده، ALU، RAM ۴×۱) | کار می‌کند |
| بسته‌بندی بلوک (ذخیرهٔ مدار به‌عنوان قطعه، کتابخانه، استفادهٔ دوباره) | کار می‌کند |
| تب «چالش‌ها»: ۶ چالش امنیتی (۴ حمله، ۲ دفاع) روی CPU شبیه‌سازی‌شده | کار می‌کند |
| عصرهای ۴ تا ۶ | AVR و ARM، PLC، ربات، کنسول VM8، CHIP-8، گرافیک انجام شد؛ «کامپیوتر کامل» در R4.6 |

**آزمایش‌شده:** ۶۶ تست خودکار در Node (برای هر ۲۴ مأموریت یک راه‌حل مرجع نوشته شده و باید پاس شود) و یک آزمون دودی در Chromium (باز شدن از `file://`، سیم‌کشی با ماوس، اسمبل، قدم‌به‌قدم، نقطه توقف، بررسی مأموریت، تعویض زبان، بدون خطای کنسول).
**آزمایش‌نشده:** Firefox، Safari، لمسی/موبایل، صفحه‌خوان.

## ۲. معماری (چیزی که باید حفظ شود)

```
src/logic.js     موتور مدار منطقی (گیت، DFF، شبیه‌ساز قطعی)       ← بدون DOM
src/cpu.js       ISA قابل طراحی، هزینه، اسمبلر، ماشین            ← بدون DOM
src/missions.js  تعریف مأموریت‌ها + بررسی‌کننده خودکار           ← بدون DOM
src/ui_*.js      فقط رابط کاربری
build.js         همه چیز را در یک dist/index.html می‌گذارد
tests/           تست‌های Node (node --test)
```

قاعده‌ها:
- سه موتور اول به DOM دست نمی‌زنند؛ هم در مرورگر و هم در Node (برای تست و بعداً Web Worker) اجرا می‌شوند.
- شبیه‌ساز قطعی است: ورودی یکسان ← خروجی و تعداد کلاک یکسان. امتیازدهی به همین وابسته است.
- هر خطا یک شیء `{code, en, p}` است تا رابط بتواند ترجمه‌اش کند.
- مدل هزینه (گیت، مگاهرتز، توان) یک **مدل بازی** است، نتیجه سنتز واقعی نیست.

## ۳. محدودیت‌های شناخته‌شده

1. فقط یک قطعه ترتیبی داریم (DFF). گذرگاه سه‌حالته و RAM در سطح گیت نداریم.
2. مدار را نمی‌شود «بسته‌بندی» کرد (مثلاً تمام‌جمع‌کننده را بلوک کرد و ۸ بار استفاده کرد). برای ساخت CPU از گیت‌ها این ضروری است.
3. CPU بازیکن در سطح رفتاری شبیه‌سازی می‌شود، نه از گیت‌های عصر ۱ و ۲ ساخته می‌شود. پیوند «گیت ← CPU» فعلاً فقط آموزشی است.
4. شبیه‌ساز مدار منطقی در هر تغییر همه گره‌ها را دوباره ارزیابی می‌کند (event-driven نیست). برای مدارهای چندهزار گیتی کند می‌شود.
5. راهنما و تور داریم ولی «آموزش تعاملی» که بازیکن را وادار به انجام هر قدم کند (مثل یک مأموریت آموزشی ۰) هنوز نیست.
6. PWA فقط وقتی کار می‌کند که صفحه روی https (مثلاً GitHub Pages) میزبانی شود؛ از `file://` نصب نمی‌شود. فایل تک‌HTML همچنان بدون اینترنت از `file://` اجرا می‌شود.
7. APK با Capacitor ساخته می‌شود (WebView). نسخهٔ debug برای نصب دستی است؛ برای Google Play باید کلید امضا (secrets) تنظیم شود.

## ۴. مراحل بعدی (به ترتیب اجرا)

### مرحله ۱ — انتشار و آزمون واقعی (۱ تا ۲ روز) ← در حال انجام
- ✅ `package.json`، `.gitignore`، PWA (manifest + service worker + آیکن)، گردش‌کارهای `.github/workflows`: `ci.yml` (تست Node و Playwright)، `pages.yml` (میزبانی + PWA)، `android.yml` (APK با Capacitor).
- ⬜ push روی GitHub، فعال‌کردن Pages (Settings ← Pages ← Source: GitHub Actions)، دیدن اجرای سبز هر سه گردش‌کار و رفع خطاهای احتمالی (گردش‌کارها روی GitHub هنوز اجرا نشده‌اند).
- ⬜ نصب APK روی یک گوشی واقعی؛ آزمایش Safari و Firefox.
- ⬜ انتخاب مجوز (مثلاً MIT) و افزودن `LICENSE`.
- معیار پذیرش: هر push روی main تست‌ها را اجرا می‌کند، سایت PWA روی https باز و قابل نصب است و APK دانلودشدنی از Actions/Release نصب می‌شود و آفلاین اجرا می‌شود.

### مرحله ۲ — مأموریت آموزشی ۰ ✅ انجام شد (۱ تا ۲ روز)
- بازیکن را وادار کن خودش قطعه بگذارد، سیم بکشد و کلید بزند؛ هر قدم با بررسی خودکار تأیید شود (به‌جای تور فعلی که فقط نشان می‌دهد).
- انجام شد: مأموریت T0 (گیت NOT) با چک‌لیست خودتیک‌خور؛ بازیکن تازه‌وارد مستقیم همین‌جا شروع می‌کند؛ اجباری نیست (L1 قفل نمی‌ماند). تست `tests/ui/tutorial.js` با ماوس.

### مرحله ۳ — فاز A: بسته‌بندی بلوک ✅ + مأموریت‌های جدید ✅ (بخش اول) — شبیه‌ساز رویدادمحور و نمودار زمانی ⬜
- ✅ عصر ۱٫۵ «ساختن با بلوک‌ها»: B1 جمع‌کنندهٔ ۴ بیتی، B2 ثبات ۴ بیتی با Load، B3 شمارندهٔ ۴ بیتی با Reset، B4 ALU چهار بیتی، B5 RAM ۴×۱؛ هرکدام راه‌حل مرجع، درس و خودآزمایی؛ B1/B2/B4 حداقل ۲ بلوک می‌خواهند. هنوز: «CPU ۴ بیتی از بلوک‌ها» (فاز B).
- ✅ بسته‌بندی بلوک: `makeBlock`/`flatten` در `logic.js`، کتابخانهٔ بلوک‌ها، سیم چندخروجی، هزینه و گیت‌های مجاز از داخل بلوک (۵ تست Node + `tests/ui/blocks.js`). محدودیت: بلوک فقط از «کل بوم» ساخته می‌شود، ویرایش‌پذیر نیست (برای تغییر، بلوک جدید بساز) و ساختار داخلش در رابط دیده نمی‌شود.
- مأموریت‌های جدید عصر ۱ و ۲: جمع‌کنندهٔ ۴ بیتی، ثبات با Load، شمارنده با Reset، ALU ۴ بیتی، RAM ۴×۴ (با درس 📘 و خودآزمایی برای هرکدام).
- بسته‌بندی بلوک (انتخاب بخشی از مدار ← قطعه با ورودی/خروجی نام‌دار ← کتابخانه).
- شبیه‌ساز رویدادمحور و نمودار زمانی (waveform).
- معیار پذیرش: ALU ۴ بیتی با ۸ عمل از بلوک‌ها ساخته شود؛ مدار ۲۰۰۰ گیتی زیر ۱۶ms برای هر تغییر.

### مرحله ۴ — فاز B: گیت ← CPU (۳ تا ۴ هفته)
- CPU ۴ بیتی مینیمال از بلوک‌های خود بازیکن؛ تست هم‌ارزی با نسخهٔ رفتاری.

### مرحله ۴٫۵ — آمادگی مسابقات (فاز G، شروع زودهنگام) ← G1 انجام شد (تب «چالش‌ها»)
هدف: کسی که بازی را تمام می‌کند پایهٔ **سخت‌افزار و سطح پایین** را داشته باشد که شرکت‌کنندگان تازه‌کار مسابقات معمولاً کم دارند. توجه: بازی جایگزین تمرین روی خود سکوهای مسابقه نیست؛ پایه می‌سازد و راه ورود را نشان می‌دهد (بخش ۷ را ببین).
- **G1 ✅ — تب «چالش‌ها» (سبک CTF، روی همین CPU):** انجام شد: ۴ حمله (کرک‌می، رمز XOR، حملهٔ زمانی، سرریز بافر) و ۲ دفاع (بررسی زمان‌ثابت، بررسی مرز) با درس و راهنمایی، تست Node و تست رابط. برنامهٔ اولیه‌اش: رمزگشایی یک برنامهٔ ناشناس (crackme اسمبلی)، شکستن چک‌کنندهٔ رمز با **حملهٔ زمانی** (تعداد سیکل‌ها در شبیه‌ساز دیده می‌شود)، رمز XOR و چک‌سام، **سرریز پشته** روی CPU خود بازیکن (پشته و RAM را داریم) و دفاع از آن. همه فقط روی ماشین شبیه‌سازی‌شدهٔ داخل بازی.
- **G2 — حالت مسابقه، ۱ هفته:** مسئله با آزمون‌های پنهان، محدودیت سیکل/اندازه، امتیاز و جدول رتبه‌بندی محلی؛ خروجی نتیجه برای اشتراک. از داوری خودکار مأموریت‌های CPU استفاده می‌کند.
- **G3 — رباتیک، بعد از AVR:** برد مجازی با حسگر و موتور (GPIO، PWM، تایمر، وقفه)، میدان دوبعدی: خط‌دنبال‌کن، مارپیچ، سومو؛ مقدمهٔ PID و حلقهٔ کنترل.
- **G4 — زبان سطح بالا، بلندمدت:** زیرمجموعه‌ای کوچک از C/Python که به دستورات همان CPU کامپایل شود؛ پل به مسابقات برنامه‌نویسی.
- **G5 — «نقشهٔ مهارت»:** صفحه‌ای که برای هر مسابقه (برنامه‌نویسی، CTF، رباتیک) نشان بدهد کدام مهارت‌ها را با مأموریت‌های انجام‌شده کسب کرده‌ای و چه چیزی مانده، با لینک رسمی تمرین.
- معیار پذیرش G1: دست‌کم ۸ چالش با راه‌حل مرجع و تست خودکار؛ هر چالش یک درس کوتاه دارد (چرا این حمله کار می‌کند، چطور جلویش را بگیریم).

### مرحله ۵ — CHIP-8 (۲ تا ۳ هفته)
- شبیه‌ساز CHIP-8 با نمایشگر، صدا و کیبورد/لمس؛ فقط ROMهای متن‌باز/homebrew/دامنه عمومی؛ تست‌ROMهای استاندارد.

### مرحله ۵٫۵ — گرافیک و GPU (حدود ۴ تا ۶ هفته؛ نیاز به نمایشگر CHIP-8 از مرحله ۵)
GPU فراموش نشده؛ جای آن بعد از نمایشگر است چون بدون صفحه نمایش GPU معنا ندارد. چهار گام، هرکدام با مأموریت و راه‌حل مرجع:
1. **نمایشگر حافظه‌نگاشت (فریم‌بافر):** صفحهٔ تک‌رنگ (اول ۱۶×۱۶، بعد ۶۴×۳۲ مثل CHIP-8) که CPU بازیکن با `OUT`/نوشتن در RAM روی آن پیکسل می‌گذارد. مأموریت‌ها: رسم خط، توپ پرنده، پونگ روی صفحهٔ واقعی (C10 فعلی با LED پیش‌درآمد آن است). این گام CPU Lab را از LED به تصویر می‌برد.
2. **PPU کاشی/اسپرایت** (مثل کنسول‌های ۸ بیتی): جدول کاشی، پالت، اسپرایت، اسکرول؛ زمان‌بندی خط‌به‌خط (scanline) و VBlank. مأموریت: پس‌زمینهٔ اسکرول‌شونده با یک شخصیت.
3. **GPU ساده:** چند هستهٔ موازی که یک «برنامهٔ سایه‌زن» کوچک را برای هر پیکسل اجرا می‌کنند. بازیکن تعداد هسته، فرکانس و توان را در مدل هزینه (مثل CPU Lab) انتخاب می‌کند. مأموریت‌ها: پر کردن صفحه با شیب رنگ، رسم مثلث با تابع لبه، مقایسهٔ زمان اجرا روی CPU تک‌هسته در برابر GPU تا بفهمد چرا گرافیک موازی است.
4. **پل به دنیای واقعی:** توضیح رابطهٔ این مدل با GPUهای واقعی (SIMD، warp، حافظهٔ مشترک) در درس‌ها؛ بدون ادعای دقت سنتز واقعی.
- معیار پذیرش: برنامهٔ اسمبلی پونگ روی فریم‌بافر اجرا شود؛ یک سایه‌زن ۱۶ خطی مثلث را روی GPU شبیه‌سازی‌شده رسم کند و تست خودکار تصویر خروجی را با مرجع مقایسه کند.
- ریسک: عملکرد شبیه‌ساز در مرورگر. اول در Web Worker و بعد در صورت نیاز WASM (بخش ۵).

### مرحله ۶ — فاز C: AVR (۶ تا ۸ هفته)
### مرحله ۷ — فاز D: ARM (۸ تا ۱۲ هفته) و فاز E: کامپیوتر کامل
### مرحله ۸ — فاز F: جامعه (ویرایشگر مأموریت، اشتراک با لینک، مسابقه)

### جزئیات فازها (مرجع)

### فاز A — تکمیل عصر ۱ و ۲ (حدود ۲ تا ۳ هفته)
- **بسته‌بندی بلوک:** انتخاب بخشی از مدار ← تبدیل به یک قطعه با ورودی/خروجی نام‌دار؛ ذخیره در کتابخانه بازیکن؛ قابل استفاده در مأموریت‌های بعدی.
- **شبیه‌ساز رویدادمحور** با صف رویداد و تأخیر گیت؛ نمودار زمانی (waveform).
- **مأموریت‌های جدید:** جمع‌کننده ۴ بیتی از بلوک‌ها، ثبات با Load، شمارنده با Reset، ALU ۴ بیتی، RAM ۴×۴.
- **مأموریت آموزشی ۰:** تور فعلی فقط نشان می‌دهد؛ این مأموریت بازیکن را وادار می‌کند خودش هر قدم را انجام دهد.
- معیار پذیرش: ALU ۴ بیتی با ۸ عمل ساخته و از طریق بررسی‌کننده خودکار پاس شود؛ مدار ۲۰۰۰ گیتی کمتر از ۱۶ میلی‌ثانیه برای هر تغییر.

### فاز B — پیوند گیت ← CPU (حدود ۳ تا ۴ هفته)
- «CPU ۴ بیتی مینیمال» به‌عنوان مأموریت نهایی عصر ۲: بازیکن ALU، رجیستر و شمارنده برنامه را از بلوک‌های خودش می‌سازد و با یک ROM کوچک برنامه اجرا می‌کند.
- **تست هم‌ارزی:** بلوک ساخته‌شده از گیت با نسخه رفتاری سریعش روی همه ورودی‌ها مقایسه شود تا بتوان آن را با نسخه سریع جایگزین کرد.
- معیار پذیرش: برنامه «جمع دو عدد» روی CPU ساخته‌شده از گیت‌ها درست اجرا شود.

### فاز C — عصر ۴: میکروکنترلر سبک AVR (حدود ۶ تا ۸ هفته)
- معماری هاروارد، ۳۲ رجیستر، SREG، اشاره‌گر پشته، Flash/SRAM/EEPROM جدا.
- مجموعه دستورات AVR را زیرمجموعه‌ای (حدود ۶۰ دستور اصلی) پیاده کن و با `simavr` مقایسه کن (تست نقش مرجع را دارد).
- پریفرال: GPIO، تایمر، وقفه، UART، PWM؛ بُرد مجازی با LED، دکمه، ۷ سگمنت، LCD.
- بارگذاری فایل Intel HEX (فقط برنامه‌های خود کاربر یا متن‌باز).
- معیار پذیرش: برنامه چشمک‌زن LED و ساعت دیجیتال با تایمر و وقفه روی بُرد مجازی؛ هر دستور پیاده‌شده یک تست دارد.
- ریسک: دقت زمانی کلاک. در ابتدا «cycle-counted» کافی است، لازم نیست cycle-accurate باشد.

### فاز D — عصر ۵: ARM (حدود ۸ تا ۱۲ هفته)
- شروع با Thumb (Cortex-M0)، بعد Cortex-M3 و NVIC.
- اسمبلر Thumb داخلی. کامپایلر C کامل در مرورگر واقع‌بینانه نیست؛ یک زیرمجموعه کوچک C یا بارگذاری ELF/BIN ساخته‌شده بیرون از بازی.
- معیار پذیرش: بوت‌لودر ساده و یک زمان‌بند دو وظیفه‌ای (RTOS مینیمال) اجرا شود؛ تست با برنامه‌های مرجع.
- ریسک: بزرگ‌ترین بخش پروژه. از زیرمجموعه کوچک شروع و گسترش تدریجی.

### فاز E — عصر ۶: کامپیوتر کامل (حدود ۸ تا ۱۲ هفته)
- نقشه حافظه، Bank Switching، کش، وقفه و DMA.
- گرافیک: فریم‌بافر ← PPU کاشی/اسپرایت ← GPU ساده. صدا با WebAudio. دسته و کیبورد.
- قالب‌های CHIP-8 (اول)، 6502، Z80.
- **ROM:** فقط بازی‌های متن‌باز، homebrew و دامنه عمومی یا ROMهایی که خود کاربر مالک آن‌هاست. هیچ ROM تجاری همراه پروژه نباشد.
- معیار پذیرش: تست‌ROMهای استاندارد CHIP-8 و 6502 پاس شوند، بعد یک بازی homebrew اجرا شود.

### فاز F — جامعه و انتشار
- ویرایشگر مأموریت، اشتراک‌گذاری طراحی با فایل یا لینک، مسابقه بهینه‌سازی.
- میزبانی ایستا (GitHub Pages) + PWA؛ نسخه دسکتاپ اختیاری با Tauri.
- مجوز پروژه را (مثلاً MIT) از همین حالا مشخص کن.

## ۵. چه موقع Rust/WASM؟
تا وقتی شبیه‌ساز در JS کافی است نیازی نیست. وقتی AVR یا ARM در حالت «حداکثر سرعت» زیر چند میلیون دستور در ثانیه ماند، فقط حلقه اصلی همان شبیه‌ساز را به WASM ببر و اول آن را در Web Worker بگذار. چون موتورها بدون DOM هستند، این جابه‌جایی رابط را عوض نمی‌کند.

## ۶. ترتیب پیشنهادی
A ← B ← (C و E با CHIP-8 می‌توانند موازی شروع شوند) ← D ← F.
CHIP-8 (در فاز E) ساده‌ترین هدف برای اجرای «بازی واقعی» است و می‌تواند خیلی زودتر از ARM بیاید.

## ۷. مسیر آمادگی مسابقات: بازی چه می‌دهد و چه نمی‌دهد

| حوزه | نمونه مسابقه‌ها | آنچه بازی همین حالا می‌دهد | شکاف | برنامه |
|---|---|---|---|---|
| برنامه‌نویسی | [IOI](https://ioinformatics.org/)، EJOI، ICPC | منطق دودویی، عملیات بیتی، فکر کردن در سطح دستور، بهینه‌سازی سیکل و اندازه | الگوریتم و ساختمان داده، زبان سطح بالا، سرعت حل مسئله | G2 و G4؛ برای الگوریتم‌ها باید روی خود سکوها تمرین کرد |
| هک / امنیت | [picoCTF](https://picoctf.org/)، CTFهای دانشجویی، [MITRE eCTF](https://ectf.mitre.org/) (امنیت سامانه‌های نهفته) | اسمبلی، پشته و RAM، پرچم‌ها، فهم اینکه برنامه روی سخت‌افزار چطور اجرا می‌شود | مهندسی معکوس باینری واقعی، وب، رمزنگاری، ابزارها | G1 و G3 |
| رباتیک | FIRST، WRO، RoboCup Junior، Eurobot | GPIO/تایمر/وقفه فقط در برنامه (عصر ۴)، منطق ترتیبی و ماشین حالت | حسگر و موتور، کنترل، مکانیک | G3 بعد از AVR |

قاعده‌ها:
- همهٔ چالش‌های امنیتی فقط روی ماشین شبیه‌سازی‌شدهٔ داخل بازی‌اند و هدفشان درک و دفاع است؛ هیچ ابزار حمله به سامانه‌های واقعی داده نمی‌شود.
- قوانین، تاریخ و شرایط شرکت هر مسابقه هر سال عوض می‌شود. صفحهٔ آمادگی مسابقه باید فقط به صفحهٔ رسمی همان مسابقه لینک بدهد و تاریخ یا شرط ثابت ننویسد.
- پیشنهاد اجرا: G1 (چالش‌های CTF) اولین قدم است چون فقط روی موتور موجود ساخته می‌شود و بیشترین فاصلهٔ آموزشی را پر می‌کند.

## مرحلهٔ G2 — تب «مسابقه» (انجام شد)
- ۶ مسئلهٔ اصیل به سبک المپیاد (جمع ارقام، شمارش یک‌ها، ب.م.م، دومین بزرگ‌ترین، وارونه‌کردن بیت‌ها، پرانتز متوازن) با تست پنهان و زیرمسئله‌های امتیازی (۲۰/۳۰/۵۰).
- داوری روی **پردازندهٔ طراحی‌شدهٔ خودِ بازیکن** انجام می‌شود (حداقل بیت داده، سیکل، اندازهٔ برنامه، گیت و مگاهرتز گزارش می‌شود).
- بایگانی مسابقه‌های واقعی (IOI، ICPC، picoCTF، MITRE eCTF، رباتیک) فقط با واقعیت‌های بررسی‌شده و لینک رسمی؛ متن مسائل واقعی کپی نشده و شرایط شرکت هر سال فرق می‌کند.
- بعدی: G5 نقشهٔ مهارت، و سپس CHIP-8 و گرافیک/GPU تا بازیکن روی سیستم خودش بازی اجرا کند.

## ژرف‌نگری درس‌ها (انجام شد)
هر ۳۰ درس بخش «ژرف‌نگری» دارد: چرا مهم است (دنیای واقعی)، مثال گام‌به‌گام با اعداد راستی‌آزمایی‌شده، اشتباه‌های رایج، گامی فراتر (مسابقه/CTF/رباتیک)، تمرین آزاد و ۲+ پرسش اضافه. داده در `src/deep/*.json`. ایده‌های بعدی: درس‌های مستقل (مفهوم‌محور) و پروژه‌های مینی.

## تب «بازی» (Arcade) — انجام شد (نخستین گام مرحلهٔ ۵٫۵)
- «Maze Bot»: یک بازی هزارتو که **روی CPU طراحی‌شدهٔ خودِ بازیکن** اجرا می‌شود. هر فریم یک دور از برنامه است: `IN` جوی‌استیک، `OUT` پنج مقدار (جای بازیکن و دشمن و وضعیت).
- فریم‌به‌فریم جلو، **عقب‌گرد**، اجرای دستور به دستور، نمایش ثبات‌ها و RAM، پخش با سرعت دلخواه، و تخمین fps از روی MHz و کلاک هر فریم.
- ویرایش برنامهٔ بازی، **کارگاه شخصیت** (پیکسل‌های بازیکن در دو فریم و دشمن، رنگ و ظاهرهای آماده) و ویرایش‌گر هزارتو.
- شخصیت پیش‌فرض اصیل است (ربات و باگ)، نه کپی از بازی‌های موجود.
- بعدی: CHIP-8 (اجرای بازی‌های آماده)، فریم‌بافر و تراشهٔ تصویر (PPU)، GPU ساده، ریخت‌گیری/صدا، چالش‌های «بازی را سریع‌تر کن» و «ضعف بازی را پیدا کن (CTF)».

## CHIP-8، گرافیک و چالش‌های بازی — انجام شد
- **تب CHIP-8:** ماشین مجازی کامل (۳۵ دستور استاندارد، صفحهٔ ۶۴×۳۲، ۱۶ کلید، تایمر ۶۰Hz) + اسمبلر داخلی + سه بازی اصیل (توپ‌پران، نقاشی، جاخالی)، قدم‌به‌قدم، عقب‌گرد، ثبات‌ها، بارگذاری فایل ch8. و ویرایش اسمبلی.
- **تب گرافیک:** تراشهٔ نمایش ۱۶×۱۶ که با خروجی OUT از CPU خودِ بازیکن فرمان می‌گیرد (PLOT، RECT، CLEAR)؛ ۵ مأموریت (قطر، قاب، شطرنج، مربع با شتاب‌دهی سخت‌افزاری، اسپرایت) با ستارهٔ درست/سریع/کوچک.
- **چالش‌های بازی (تب بازی):** A1 سرعت (بهینه‌سازی با حفظ رفتار)، A2 پرچم CTF (عبور از دیوار)، A3 وصلهٔ اشکال.
- بعدی: نوشتن مفسر CHIP-8 به زبان اسمبلی CPU خودت (پل کامل)، PPU با کاشی و پس‌زمینه، صدا، سپس AVR و ARM.

### وضعیت v1.4 — AVR و ARM انجام شد
- تب «AVR / ARM»: اسمبلر و شبیه‌ساز با کد ماشین واقعی، ۶ مأموریت با تست پنهان و ستاره، جدول مقایسهٔ AVR/ARM/CPU خودت.
- بعدی: Thumb، کامپیوتر کامل (RAM/GPU/ROM قانونی)، مفسر CHIP-8 به اسمبلی CPU خودت، PPU و صدا.

### وضعیت v1.5 — PLC انجام شد
- تب PLC: نردبان متنی با نمایش زندهٔ نردبان، چرخهٔ اسکن، تایمر و شمارنده، ۵ مأموریت صنعتی با ستاره.
- بعدی: Structured Text، ورودی آنالوگ، شبیه‌ساز فرایند (مخزن/آسانسور) و ربات؛ اتصال به مسابقات رباتیک.
- افزوده: مأموریت‌های حلقه‌بسته P6 (مخزن با نشتی) و P7 (آسانسور سه‌طبقه)؛ ماشین شبیه‌سازی‌شده خروجی‌های PLC را می‌خواند و ورودی‌ها را می‌سازد.

### وضعیت v1.7 — ربات خط‌دنبال‌کن
- تب «ربات»: برنامهٔ AVR/ARM خودت سنسورها را می‌خواند و موتورها را می‌راند؛ ۵ مسیر + مسیر قرینهٔ پنهان؛ ستاره: پایان / مسیر پنهان / سرعت.
- بعدی: PWM و PID، سنسور فاصله (مبارزه/ماز)، ربات سومو، Structured Text برای PLC، کامپیوتر کامل.

### وضعیت v1.8 — کنسول من (VM8 روی CPU خودت)
- پل اصلی پروژه: مفسر بایت‌کد VM8 را به اسمبلی CPU خودت می‌نویسی و بازی‌ها روی پردازندهٔ طراحی‌شدهٔ تو اجرا می‌شوند (نمایش ۱۶×۱۶، کلیدها، نرخ فریم بر پایهٔ کلاک CPU).
- بعدی: مفسر CHIP-8 کامل روی CPU ۱۶ بیتی با RAM بزرگ‌تر، صدا، PPU، کامپیوتر کامل (RAM/GPU/ROM قانونی).
- افزوده در v1.8: ۵ مأموریت بازی‌نویسی VM8 (قطر، دونده، هدایت نقطه، شمارندهٔ آتش، توپ و پدل) با داوری فریم‌به‌فریم و اسکریپت‌های کلید پنهان؛ بازی را می‌شود روی CPU خودت اجرا کرد.


## یادداشت: مرجع زبان‌ها (v2.33)
- مرجع اسمبلی AVR/ARM، بازی‌های VM8 و زبان Mini با مثال‌های اجراشدنی داخل راهنما ✅ (`src/asmref.js`).
- اصلاح باگ شبیه‌ساز AVR: دستور `call` شناخته نمی‌شد (کد 0x940E).

## یادداشت: بازبینی سختی (v2.37)
- شاخص‌ها (ترانزیستورهای مرجع، خط‌های برنامهٔ مرجع) نشان دادند: آزمایشگاه منطق بعد از L3 زیگزاگ است (L4 با ۴۲ ترانزیستور زودتر از L5 تا L7 با ۲۰ تا ۲۶ می‌آمد) و کنسول بین G4 (۳۸ بایت) و G5 (۱۱۲ بایت) پرش ۳ برابری داشت.
- اصلاح: L4 تا L9 بعد از حل L3 همه باز می‌شوند (ترتیب نمایش و شناسه‌ها و سیوها بدون تغییر)؛ مأموریت G4b «توپ فنری» (۶۶ بایت) بین G4 و G5 اضافه شد.
- هنوز: مسئلهٔ P1 مسابقه (مجموع ارقام) از انتظار برای «اولین مسئله» سخت‌تر است؛ ترتیب PLC (P3 چراغ راهنما از P4 و P5 سنگین‌تر، P8 قبل از P6) و مرز ستارهٔ دوم L1 تا L7 (برابر مرجع) دست‌نخورده ماند. تنظیم نهایی آستانه‌ها باید با داده از «حالت پژوهش» انجام شود.
- (v2.38) برچسب سختی ●/●●/●●● کنار مسائل مسابقه و مسیر اسمبلر (از روی اندازهٔ حل مرجع) و مأموریت‌های PLC (از روی مفهوم). ترتیب PLC عمداً عوض نشد چون قفل ندارد و آزمون‌ها به جایگاه‌ها وابسته‌اند.

## v2.39 — layout and editing comforts
Done: header in two rows with a ⚙ settings menu; undo/redo in the logic lab; next-mission button and best-result bar; `?` opens help.
Compared with Turing Complete, Logisim and the Zachtronics games we still lack: undo/redo in the CPU/asm editors (they use plain text areas, so the browser's own undo works), a cycle/size histogram against other players (needs a server), and shareable circuit codes.

## v2.43 — depth: side missions
Done: nine optional ✦ logic missions between the old ones (L2b, L3b, L5b, L7b, L7c, L9b, S1b, B1a, B3b), each with lesson, deep dive, hints, recipe and a tested reference circuit; unlocking by `after`; the main path skips them; stars count toward titles, "Logic complete" does not need them; new achievement "Explorer of side paths" (20 achievements now).
Not done: side missions for the CPU, PLC and contest tracks; star thresholds of the new missions are par-equals-reference guesses and need real players.

## v2.44 — depth: CPU side missions
Done: five optional ✦ CPU missions (C2b, C2c, C4b, C5b, C7b) with lessons, deep dives, hints, reference programs and measured pars; the CPU list marks and unlocks them like the logic ones; the explorer achievement counts both labs. Fixed a v2.43 slip: the "next step" suggestion on the hub treated a side mission as the previous mission, so after L2 it skipped ahead; it now follows the main path (regression test in `tests/ui/sidemissions.js`).
Not done: side missions for PLC, robot and contest tracks; pars are measured from my reference programs and need real players.

## v2.45 — depth: PLC side missions
Done: P1b, P2b, P3b, P4b (ladder and ST references, hidden tests, fuzz robustness, oracle tests). The PLC mission list is looked up by id in the tests, so side missions can be inserted anywhere.
Not done: side missions for the robot and contest tracks; PLC missions are all open from the start (no unlocking), so ✦ only marks them.

## v2.46 — depth: robot side missions
Done: R1b, R2b, R4b, R5b with their own tracks, ✦ markers in the track list, tests on both chips and in the mirror. A staircase with 200 mm legs turned out to be unsolvable for the reference program (it lost the line at the corners), so the legs were widened to 400 x 250 mm.
Not done: PWM side tracks; side missions for the contest track; robot missions have no unlocking (all open), so ✦ only marks them.

## v2.47 — review follow-ups (priority order from the multi-perspective critique)
Done:
1. **Corrupt saves can no longer brick the game.** `App.sanitizeSave` keeps the type of every default key (a plain object stays a plain object, etc.) and drops `__proto__`/`constructor`; used by both `load()` and `importSave()`. Found by importing `{"logic":null}`, which crashed every start-up afterwards. Tests: `tests/savesafety.test.js`, `tests/ui/savesafety.js` (8 malformed saves, incl. XSS payloads, then a reload).
2. **One unlock rule.** `Missions.isUnlocked/prevMain` replace three copies (logic list, CPU list, hub "next step"). Test: `tests/unlock.test.js`.
3. **Screen-reader basics.** `App.announce` (polite live region) speaks every judged result; `App.live` marks the result boxes of the logic, CPU, PLC, machines, console, cluster, contest and graphics tabs; all canvases have names. Test: `tests/ui/a11y.js`.
4. **The circuit board works with the keyboard** (the core of the game was mouse/touch only): Tab to the board, `[ ]` select a part, `e` a wire, arrows move (Shift = big step, one undo step per burst), Enter flips a switch or pulses the clock, `w` starts a wire (then `[ ]` target, Up/Down pin, Enter connects, Esc cancels), Delete removes, `?` reads the help aloud. Test: `tests/ui/boardkeys.js` builds and runs IN → NOT → OUT without the mouse.
Not done: a real screen-reader pass (NVDA/VoiceOver) and an axe/Lighthouse scan (no network here); keyboard on the other graphical editors (FSM diagram, ladder drag, puzzle maker); a focus order review; reduced-motion was never tested; contest/PLC/robot unlocking; the real test is still three fresh players (G8).

## v2.48 — sprite and picture painter
Done: `spriteed.js` (DOM-free) + `ui_sprite.js`. CHIP-8 tab: paint an 8×N sprite (flip, invert, shift, load one from your program, insert as `DB` lines) or a whole 64×32 screen that becomes a complete program (DRW chunks). Console tab: paint a 16×16 picture that becomes VM8 PLOT code, with a live byte meter (the ROM holds only 192 bytes, about 46 pixels). Mouse, touch and keyboard (arrows + Space). Tested by RUNNING the generated code on the real emulators and comparing pixels (random and extreme pictures).
Not done: multi-colour tiles or animated sprites (the machines are 1-bit); a tile-map editor; painting for the arcade (Maze Bot) board; the VM8 painter cannot hold large pictures by design.

## v2.49 — Tetris for the CHIP-8
Done: a complete Tetris sample ROM in the CHIP-8 tab (7 pieces, rotation, walls, soft drop, full-row removal, lines counter, game over and restart), about 780 bytes of annotated assembly plus a 160-byte board. Choosing it sets the speed to 100 instructions/frame (a ROM can now ask for its own speed with `ipf`). Keys: pad 4/6 (Q/E) move, 5 (W) rotates, 8 (S) drops.
Tested as a program (`tests/tetris.test.js`): every game tick of 12 random games (the screen must equal board + falling piece, with the walls), 24 fast-gravity games with many game overs and restarts, `clear_lines` and `coll` against JS oracles on 400 and 600 random inputs, rotation, wall stops and three clear scenarios (one row, four rows, two split rows).
Found by those tests and fixed: the ROM leaked one stack entry per game over (stack overflow after ~16 restarts); the CHIP-8 canvas was stretched to a square for every ROM (now 2:1).
Not done: score, levels and speed-up, next-piece preview, sound, wall kicks; a Tetris for the VM8 (its ROM is 192 bytes) or for the player's own CPU (256-byte RAM); not tried against a third-party Tetris ROM.


## v2.50 — C for the AVR
Done: a C subset compiler for the AVR (`src/cc.js`), the Assembly/C switch in the Machines tab with generated-assembly view, the help page "C for AVR", random-program oracle tests.
Not done: C for ARM (the parser/checker are target independent, only `genAvr` is AVR specific, so a back-end can be added), C for the CHIP-8 or VM8, 16-bit types, pointers, a debugger that maps AVR steps back to C lines, and C in the robot tab. Compiled code is often slower and larger than hand-written assembly, so ★2/★3 are harder in C (the GCD mission still earns all three).

## v2.51 — C for the ARM
Done: an ARM back-end for the same C subset (`genArm` in `src/cc.js`, shared parser and checker), the language switch for both chips, the help page runs every sample on both chips, the oracle tests run on both targets.
Not done: Thumb, C for the CHIP-8 or VM8, 16/32-bit types (the ARM could use them natively; the language is still 8-bit on purpose so one file runs on both chips), a source-level debugger.

- **v2.51.1** C compiler stress fuzz + ARM expression-argument fix. Not tested: real avr-gcc / arm-gcc output, real devices.
- **v2.51.2** Numeric fields on phones: challenge/arcade inputs open the full keyboard (the numeric keypad has no comma), a "," button inserts a comma, and Persian/Arabic-Indic digits and the Arabic comma are accepted (`App.normDigits`). Not tried on a real phone keyboard.
- **v2.51.3** Credits: author, homepage and repository in `package.json` (single source), `<meta name="author">`, a README line and an "About" block in the ⚙ menu (name, version, source link). The name "MyRoboSoft" is taken from the GitHub organisation; real names and a LICENSE are still to be chosen by the owner.
- **v2.51.4** `release.yml`: a tag `v*` now creates a GitHub Release with the single-file game attached (separate from the APK job, so a failed APK build cannot block it). Fixed the signed-APK step in `android.yml` (its `if` could never see the step-level `env`). Not run on GitHub yet: the workflows are only syntax-checked here.
- **v2.52.0** Python subset for the AVR and ARM (`src/py.js`): a front end onto the C compiler's tree, so both chips and the assembly view are shared. Stress-fuzzed against a JS oracle (4 modes x 110 programs x 2 chips x 6 inputs) plus 4 mutation checks; help page with 4 runnable samples. It is NOT MicroPython (no imports, floats, strings, `machine.Pin`). Not tried on a real phone or with a Persian-speaking proofreader.
- v2.53.0: language comparison panel (assembly vs C vs Python) in the Machines tab, with a "measure my code" row.
- v2.54.0: robot tab accepts C and Python (same simulator, judge and stars as assembly).
- v2.55.0: robot tracks R7b (gentle cup / P control), R8 (count the bars), R9 (school zone between bars); C and Python examples for R6, R7 too.
