# CPU Forge — کارگاه پردازنده

> ساخته‌شده توسط **MyRoboSoft** — کد منبع: https://github.com/myrobosoft/cpuforge


بازی آموزشی: از گیت منطقی شروع کن، حافظه و شمارنده بساز، بعد CPU خودت را طراحی کن و برایش اسمبلی بنویس.
همه‌چیز آفلاین و داخل **یک فایل HTML** اجرا می‌شود. نصب، سرور و اینترنت لازم نیست.

## حالت پژوهش (اختیاری، برای معلم/پژوهشگر)
در کارت «درجه» روی نقشهٔ راه بخش «🔬 حالت پژوهش» هست. به‌طور پیش‌فرض **خاموش** است. اگر روشنش کنی، همین دستگاه یک خط زمانی بی‌نام نگه می‌دارد: کدام تب و مأموریت، چه وقت، ستارهٔ هر داوری و دفعات باز شدن راهنما (سطح ۱ و ۲). کد، نام و هیچ متنی ذخیره نمی‌شود و چیزی به جایی فرستاده نمی‌شود. «⬇ خروجی JSON» پروندهٔ `cpu-forge-research-<id>.json` را می‌دهد که خلاصهٔ هر مأموریت (تعداد داوری، حل‌شدن، بهترین ستاره، راهنماها، زمان تا اولین حل، زمان با سقف ۵ دقیقه برای هر وقفه) و همهٔ رویدادها را دارد. «🗑 حذف» همه را پاک می‌کند. برای سنجیدن یادگیری هنوز باید پیش‌آزمون و پس‌آزمون جدا بگیری. کد در `src/research.js`، تست‌ها در `tests/research.test.js` و `tests/ui/research.js`. محدودیت: مسئلهٔ تب‌های مسابقه و چالش و ماشین و ربات و PLC و خوشه و بازی ثبت می‌شود؛ کنسول و CHIP-8 و آرکید فقط به‌صورت «تب» و «داوری» بدون شناسهٔ مأموریت.

## منحنی سختی
بعد از حل L3 همهٔ مأموریت‌های L4 تا L9 باز می‌شوند (بازیکن می‌تواند اول مولتی‌پلکسر یا دیکودر را بزند و تمام‌جمع‌کننده را بعد). در کنسول مأموریت «توپ فنری» (G4b) پل بین شمارندهٔ آتش و پدل است. جزئیات و موارد باقی‌مانده در `ROADMAP.md`.

کنار مسائل مسابقه، مسیر اسمبلر و مأموریت‌های PLC یک راهنمای سختی (●، ●●، ●●●) هست؛ برای مسابقه و اسمبلر از روی اندازهٔ حل مرجع و برای PLC از روی مفهوم. این فقط راهنماست، نه تضمین.

## چقدر دقیق است؟ (راهنما ← «چقدر دقیق است؟»)
پرچم‌ها و پرش‌های AVR و شرط‌ها و پرچم‌های ARM با فرمول‌های مستقل سنجیده می‌شوند (`tests/fidelity.test.js`)؛ شمار ترانزیستور و کلاک و توان و فیزیک ربات/PLC ساده‌شده‌اند و همین در راهنما صریح نوشته شده است. اثر آموزشی بازی هنوز روی بازیکن واقعی سنجیده نشده.

## مرجع زبان‌ها در راهنما (AVR، ARM، VM8، Mini)
دکمهٔ «راهنما» حالا چهار صفحهٔ مرجع دارد: **اسمبلی AVR**، **اسمبلی ARM**، **بازی‌های VM8** و **زبان Mini**. هر صفحه معرفی، نکته‌های مهم (ثبات‌ها، پرچم‌ها، حافظه، نحو)، جدول دستورها با چرخه و پرچم، و چند مثال دارد. هر مثال دکمهٔ «▶ اجرا در همین‌جا» (خروجی و چرخه؛ برای VM8 تصویر صفحه؛ برای Mini اسمبلی ساخته‌شده) و «📋 کپی» دارد. راهنما از روی تبی که باز است صفحهٔ درست را باز می‌کند (ماشین‌ها و ربات بر اساس تراشه، کنسول بر اساس زبان). داده‌ها در `src/asmref.js` است و `tests/asmref.test.js` همهٔ مثال‌ها را واقعاً اجرا می‌کند.

## نقشهٔ کلی (چهار دنیا)
| دنیا | تب‌ها | چه می‌سازی |
|---|---|---|
| 🔌 سخت‌افزار | منطق، CPU، AVR/ARM | گیت‌ها، حافظه، ALU، CPU خودت و دو تراشهٔ واقعی |
| 💻 نرم‌افزار | چالش‌ها، مسابقه، CHIP-8 | اسمبلی، زبان Mini، مسائل مسابقه (با چالش روزانه) و بایگانی |
| 🤖 کنترل | PLC، ربات، خوشه | نردبان و Structured Text، ربات خط‌دنبال‌کن، ماشین چندهسته‌ای |
| 🎮 ساخت | بازی، گرافیک، کنسول، کامپیوتر من | بازی، مفسر VM8 روی CPU خودت، کامپیوتر کامل با بودجه |

نقشهٔ راه بازی (شروع، ادامه، پروفایل، دستاوردها) و تاریخچهٔ تغییرات در `ROADMAP.md` و `CHANGELOG.md` هستند.

## اجرا
`dist/index.html` را در Chrome، Edge یا Firefox باز کن (دابل‌کلیک کافی است).

## ساخت و تست (فقط اگر کد را تغییر دادی)
نیاز: Node 18 یا بالاتر، بدون نصب هیچ بسته‌ای.
```
node build.js                                   # می‌سازد: dist/index.html
node --test tests/logic.test.js tests/cpu.test.js tests/lessons.test.js tests/blocks.test.js tests/challenges.test.js   # ۹۳ تست
node tests/ui/logic_missions.js                 # (اختیاری، نیاز به Playwright) همهٔ مأموریت‌های منطق را با ماوس در رابط می‌سازد
node tests/ui/cpu_missions.js                   # (اختیاری) همهٔ مأموریت‌های CPU را در رابط اجرا می‌کند
```

## راهنما داخل بازی
دکمهٔ ❓ در نوار بالا: شروع سریع، مرجع اسمبلی (با مثال‌هایی که با یک کلیک در محیط آزاد باز می‌شوند)، واژه‌نامه و تور. هر مأموریت راهنمایی مرحله‌ای دارد.

## انتشار (git، PWA، اندروید)
- `git push` روی main: `ci.yml` تست‌ها را اجرا می‌کند؛ `pages.yml` سایت PWA را روی GitHub Pages می‌گذارد (یک بار در Settings ← Pages منبع را GitHub Actions کن)؛ `android.yml` فایل APK را می‌سازد (Artifacts). با تگ `v0.5.0` همان APK به Release هم اضافه می‌شود.
- امضای نسخهٔ release: secrets با نام `ANDROID_KEYSTORE_B64`، `ANDROID_KEYSTORE_PASSWORD`، `ANDROID_KEY_ALIAS`. بدون آن‌ها فقط APK آزمایشی (debug) ساخته می‌شود.
- `dist/` پس از `npm run build` شامل `index.html` (تک‌فایل) و فایل‌های PWA است.

## بلوک‌ها
دکمهٔ «📦 ذخیرهٔ این مدار به‌عنوان بلوک» کل مدار روی بوم را (کلیدها = ورودی، LEDها = خروجی؛ نام‌ها باید یکتا باشند) به یک قطعه با پایه‌های نام‌دار تبدیل می‌کند. بلوک‌ها در «بلوک‌های تو» می‌مانند و در همهٔ مأموریت‌ها و محیط آزاد قابل استفاده‌اند (چندخروجی و ترتیبی هم کار می‌کند). ترانزیستورها و گیت‌های مجاز از داخل بلوک حساب می‌شوند، پس نمی‌شود با بلوک قانون مأموریت را دور زد.

## چالش‌های امنیتی
تب «چالش‌ها»: شش معمای سبک CTF روی CPU شبیه‌سازی‌شده (کرک‌می، رمز XOR، حملهٔ زمانی، سرریز بافر، و دو دفاع: بررسی زمان‌ثابت و بررسی مرز). فقط داخل شبیه‌ساز؛ به هیچ سامانهٔ واقعی دست نمی‌زند. کد: `src/challenges.js` (بدون DOM) و `src/ui_chal.js`.

## عصر ۱٫۵
پنج مأموریت که از بلوک‌ها استفاده می‌کنند: جمع‌کنندهٔ ۴ بیتی، ثبات با Load، شمارندهٔ ۴ بیتی با Reset، ALU چهار بیتی و RAM ۴×۱ (در لیست مأموریت‌ها: B1 تا B5).

## موبایل
چیدمان تک‌ستونی، هدر فشرده، فهرست مأموریت به‌صورت نوار افقی، دکمه‌های بزرگ‌تر برای لمس. بوم مدار روی گوشی به‌طور پیش‌فرض ۱٫۵ برابر است (دکمه‌های 🔍): سیم‌کشی و جابه‌جایی قطعه با لمس، کشیدن فضای خالی بوم را جابه‌جا می‌کند و کشیدن سیم کنار لبه بوم را خودکار اسکرول می‌کند.

## درس‌ها
کنار هر ۲۴ مأموریت یک کارت 📘 درس هست (فارسی/انگلیسی): توضیح، نکتهٔ کلیدی، یک دموی زنده (کلیدهای ورودی و جدول درستی / قدم‌به‌قدم برای مدارهای ترتیبی / اجرای دستور‌به‌دستور برنامهٔ مرجع برای CPU) و یک خودآزمایی.

## ساختار
- `src/lessons_data.js`، `src/lessons.js`: متن درس‌ها، موتور ردگیری اجرا و کارت درس
- `src/solutions.js`: راه‌حل‌های مرجع (هم در راهنما نمایش داده می‌شوند هم تست می‌شوند)
- `src/help.js`: راهنما، تور و راهنمایی مرحله‌ای
- `src/logic.js`، `src/cpu.js`، `src/missions.js`: موتورها (بدون DOM، هم در مرورگر هم در Node)
- `src/ui_*.js`، `src/style.css`: رابط کاربری
- `tests/`: تست‌ها، شامل یک راه‌حل مرجع برای هر مأموریت
- `ROADMAP.md`: وضعیت، محدودیت‌ها و مراحل بعدی

## مجموعه دستورات CPU
۳۴ دستور آماده: `NOP HLT MOV LDI LD ST LDX STX ADD SUB ADDI INC DEC AND OR XOR NOT SHL SHR CMP CMPI MUL JMP JZ JNZ JC JNC JN CALL RET PUSH POP IN OUT`.
بازیکن انتخاب می‌کند کدام‌ها در CPU او باشند و حتی شمارهٔ اپکد هرکدام را تعیین می‌کند. اسمبلر از روی همین انتخاب ساخته می‌شود.
پرچم‌ها: Z (صفر)، C (رقم نقلی / قرض)، N (بیت بالا). فقط دستورهای ALU پرچم را تغییر می‌دهند.

## Contest tab
Original olympiad-style problems with hidden tests and subtask scoring, judged on your own CPU design, plus an archive with official links of real contests (`src/contest.js`, `src/ui_contest.js`).

## Deep dive
Every lesson has a "Deep dive" (real-world context, worked example, common mistakes, going further, extra quiz). Data: `src/deep/*.json`, validated by `tests/lessons.test.js`.

## Arcade tab
`src/arcade.js` + `src/ui_arcade.js`: Maze Bot runs on your own CPU, frame by frame (rewind, instruction step, register view), with a character/maze editor.

## CHIP-8, Graphics, game challenges
`src/chip8.js` (VM + assembler + ROMs), `src/gpu.js` (display chip missions), `src/arcade.js` (Maze Bot + challenges A1-A3).

## AVR / ARM (Machines tab)
Real 16-bit AVR (ATmega328P-style) and 32-bit ARMv4 opcodes, assembler with hex listing, step/back/run, registers + flags + memory, six missions (M1–M6) with hidden tests and stars (correct / fast / small), and a comparison table (AVR 16 MHz, ARM 50 MHz, your own CPU). Simplified I/O (AVR: PINB/PORTB, ARM: SWI); no Thumb, interrupts or peripherals; ARM cycles are an ARM7TDMI-style estimate.

## PLC (ladder logic)
Text ladder logic with a live ladder drawing, scan-cycle simulator (1 scan = 100 ms), SET/RST latches, TON timers, CTU counters, rising-edge contacts, and compile-time checks (double coil, writing inputs, undefined timers). Seven missions: P1–P5 (seal-in, interlock, traffic light, conveyor counter, tank alarm) judged on hidden input timelines, and closed-loop P6–P7 (simulated tank with a leak, three-floor elevator) where a simulated machine reads your outputs and drives your inputs. Stars: correct / robust (hidden scenarios) / compact. Simplified: no analog values, no Function Block Diagram or Structured Text.

## Robot (line follower)
A 2D line-following robot driven by your own AVR or ARM program: 3 line sensors (PINB / SWI 2), 2 motors with forward/reverse (PORTB / SWI 1), MCU scaled to 100 kHz (1000 cycles = 10 ms tick). Five tracks (bend, right angles, sine wave, dashed line, full circuit), a hidden mirrored track per mission, stars (finish / hidden track / fast). Simplified: flat physics, no PWM or wheel slip.

## My Console (VM8 on your own CPU)
The bridge between the CPU lab and games: VM8 is an original 15-opcode bytecode console (16×16 screen, key byte per frame). You write its interpreter in the assembly of the CPU you designed; games written in VM8 then run on your processor. Judged by comparing your CPU's OUT stream with a host reference VM on three bundled games plus a hidden opcode torture test, with a speed star based on cycles per VM instruction. Live play with keyboard/on-screen keys and frames-per-second at your CPU's estimated clock.

### C compiler stress fuzz (v2.51.1)
`tests/ccfuzz.test.js` generates random C programs (pure functions, nested calls, expression arguments, arrays, compound ops, all loop forms with break/continue), compiles them for AVR and ARM in four modes (few registers, many variables that spill, forced long jumps, both) and compares every run with a JavaScript oracle. It found one real bug (ARM crashed on `f(a+1)`); `compile()` now also never throws, it returns an `internal` error instead.

### VM8 game missions
Five programming-contest style missions (diagonal, runner, steer a dot, fire counter, paddle and ball): write VM8 games judged frame by frame, pixel by pixel, against a reference on visible and hidden key scripts (stars: visible / hidden / compact). Preview on the host VM or send the game to your own console to run it on your own CPU.

## CPU datasheet
The 📄 button in the CPU design panel downloads a printable datasheet (Persian or English, follows the UI language) for the CPU you designed: instruction table with binary/hex opcodes, word format, cycles, flags, cost/clock/power and an encoded example. Print it or save as PDF from the browser.

## Waveform viewer
In the CPU tab (program sub-tab) the 📈 panel records an execution (PC, instruction, R0–R7, Z/C/N, OUT per cycle), shows it as a zoomable timing diagram with a cursor read-out, and exports a VCD file that opens in GTKWave/Surfer. `src/wave.js` is the DOM-free engine (also has `plcTrace`).

## Personal records and share codes
Contest tab: per problem, the best cycles / program size / gate count among full-score runs are kept. Each result has a code like `CF1-P2-2s-4k-a-595-fa`; paste a friend's code to compare the three numbers. The code check only catches typos; it is not proof of a result.

## Truth table → circuit
Logic lab → sandbox → 🧮 panel: click output cells (0/1/x), the game minimises each output (Quine–McCluskey, exact cover) and builds the gates (AND/OR/NOT or NAND-only) on the board. The circuit is verified against the table before it is placed. Engine: `src/synth.js`.

## Your own contest problems
Contest tab → 🛠 My problems → + New. Write a statement and tests in a tiny text format (`#sample`, `#sub 30 label`, `input > expected`), optionally give a reference solution and press ⚡ to fill the expected outputs. The problem is then judged on your own CPU like the built-in ones. The share code (`CFP1.…`, contains the hidden tests) lets someone else import it. Engine: `src/custom.js`.

## Mini language
Contest tab → Language → Mini. A tiny C-like language (`x = expr; out(e); x = in(); if/else; while`, `+ - & | ^`, constant shifts, comparisons, `! && ||`) compiled to assembly for **your own CPU design**. Variables live in registers; if the design lacks an instruction (e.g. AND on Nano-4) the compiler says which one. The compiled assembly is shown next to the hand-written reference's cycles/bytes. Engine: `src/mini.js`.

## State machines
Logic lab → sandbox → 🔁 panel: define states, inputs (0–2), Moore outputs and every transition. The game assigns binary codes (state 0 = reset), simplifies the next-state logic (Quine–McCluskey, unused codes are don't-cares), adds D flip-flops and a CLK, draws the state diagram and verifies the circuit by replaying every reachable path from reset. Engine: `buildFsm` / `verifyFsm` in `src/synth.js`.

## Test bench & bug hunt
Logic lab → sandbox → 🧪 panel. Write a script (`A=1 B=0`, `expect S=1`, `clk`) and run it on your own circuit, or on a bug-hunt mission (BH1–BH4): the script must pass on the correct circuit and fail on every hidden buggy copy (a gate swapped or a wire stuck-at; equivalent mutants are removed). Stars: all bugs caught, then compactness (par = greedy minimum test set). Engine: `src/bench.js`.

## Challenge packs
Contest tab → 📦 Challenge packs. Export any of your own problems as one JSON file (title, author, statement, tests — never reference solutions), or import a pack from a file or pasted JSON. A checksum detects edited or damaged files; invalid problems inside a pack are skipped with a reason. A sample pack with three problems can be downloaded as a template for teachers. Engine: `packExport` / `packImport` in `src/custom.js`.

## Write your own assembler
Contest tab → 🔧 Write your own assembler (A1–A5). Your program, running on your own CPU, receives the **text** of a VM8 program (one ASCII code per `IN`, ended by a 0 byte) and must print the machine-code bytes the host assembler produces: A1 hex pairs → bytes, A2 decimal numbers, A3 every label-free instruction, A4 labels and jumps (backward references only, label table in RAM), A5 two passes (the source arrives twice, so jumps may point forward). Mini now has `mem[i]` arrays and uses `ADDI` for constants, which is what makes the Mini reference solutions possible. Engine: `src/asmtrack.js`.

## Your own ALU in your own CPU (B6)
Logic lab mission **B6** asks for a 4-bit ALU (A3..A0, B3..B0, OP2..OP0 → C, Y3..Y0; ADD, SUB with borrow, AND, OR, XOR; op codes 5–7 give zeros). The panel “🔌 Use as my CPU ALU” (in B6 and in the sandbox) checks all 2048 rows and seats the circuit. A 4-bit CPU can then select the “gate-level ALU”: ADD/ADDI/INC, SUB/DEC/CMP/CMPI, AND, OR and XOR run through the player's own gates, the cost panel uses the circuit's real transistor count, and the clock follows its longest gate path. 8- and 16-bit CPUs report a design error if the gate-level ALU is selected.

## Console sound and timer (R4.4)
VM8 has two new instructions on the previously unused opcode E: `BEEP Vx` (operand 0) sends `OUT 0xF2, OUT Vx` — a tone for the next frame (0 = silence; note *n* sounds at 55·2^(n/12) Hz, n ≤ 96) — and `TIME Vx` (operand 1) loads the number of frames shown so far (your interpreter counts its own FRAMEs in RAM[9]). The reference interpreter supports both; an interpreter without them keeps its three stars and misses the separate 🎵 bonus (a jingle ROM judged on the exact OUT stream). Console tab: a 🔊 toggle plays one square-wave tone per frame (WebAudio) and the panel shows the current note and frequency. Game missions G6 (beep on fire) and G7 (blinker with a metronome) judge screens and tones frame by frame.

## Cluster: a small multi-core machine (R4.5)
The **Cluster** tab is a grid of tiny cores (2×1 or 2×2). Each core has its own program (≤ 10 instructions, registers X and Y, values −999…999) and talks to its W/E/N/S neighbours through blocking ports: a read waits until the neighbour has offered a value, a write waits until the neighbour has taken it. The IN core reads the input stream, the OUT core writes the output stream. The machine is synchronous and deterministic (one instruction per core per cycle) and detects **deadlock**. Missions: C1 relay (2x+1), C2 two lanes — triangle numbers by repeated addition, where the grid has to beat the reference single-core program on every test (the “try on one core” button runs your own single-core program on the same tests), C3 filter-and-double (compact star). Judging: visible test, hidden tests (cycle-limited), and the mission's third star.

## My Computer: parts, budget and a scorecard (R4.6)
The **My Computer** tab builds a whole machine around your own CPU design: memory (on-chip RAM from your gates / SRAM chip / DRAM chip with wait states and refresh), display (LED matrix driven by the CPU, LED matrix with controller, slow e-paper), speaker, power supply (coin cell / 2×AAA / USB), clock (25–100 %) and the software (your own VM8 interpreter from the Console tab, or licensed reference firmware for a price). Scenarios B1–B5 (pocket bouncer, arcade cabinet, battery badge, jingle box, budget handheld) have a frame-rate target, a budget, a gold price and sometimes a power limit. Nothing is guessed: the game ROM is run through the interpreter on your CPU, counting cycles and memory accesses per frame; wait states, display driving and DRAM refresh add to that, and the clock (a CPU rated at N MHz runs at N kHz in these scenarios) turns it into fps. The scorecard checks correctness, fps, supply capacity, scenario power limit, speaker and price; stars: all requirements / with your own interpreter / within the gold price. Prices and power are a simple model (CPU price = gates without RAM ÷ 25).

## Mini on the console
In the Console tab, the interpreter can be written in **Mini** instead of assembly (language select). The compiler targets your own CPU; the compiled assembly is shown under the judge result. "Load a reference interpreter" loads the Mini version in this mode. The Mini reference passes all three stars and the jingle bonus on Classic-8; it needs LDX/STX, so CPUs without them report which instruction is missing.

## Robot PWM missions (R6, R7)
Two new robot missions simulate **PWM**: in them each motor bit is averaged over the 10 ms physics step, so switching a motor on and off fast (a software PWM loop in AVR or ARM assembly) sets the wheel speed to the fraction of time it was on. R6 "speed limit" forbids going faster than 0.56 mm per tick; R7 "the cup" forbids turns sharper than 0.006 rad per tick, which rules out the old pivot-on-one-wheel follower. Reference programs for both architectures use a small proportional controller with an 8-level software PWM. The five classic missions (R1-R5) keep the old model exactly: the last value written to the motor port counts.

## PLC: Structured Text
The PLC tab has a language select: **Ladder (text)** or **Structured Text** (an IEC 61131-3 subset): `Q0 := (I0 OR Q0) AND NOT I1;`, `IF / ELSIF / ELSE / END_IF`, `TON(T0, 30, expr);`, `CTU(C0, 5, expr, reset);`, `RISE(x)`, `XOR`, `(* comments *)`. Both languages run on the same scan machine and are judged by the same tests (hidden fuzz timelines, plant missions, compactness star). The important difference is taught in the lesson: a ladder coil is rewritten every scan, but an ST variable keeps its value until a statement assigns it again, so `IF c THEN Q0 := TRUE; END_IF;` sticks like SET. Timers and counters must be called at the top level so they run every scan. The right-hand pane shows the source lines that ran in the last scan, plus a watch list of M bits, timers and counters.

Structured Text also has **integers and analog values**: `+ - * / MOD`, comparisons, 16 integer registers `N0..N15`, analog inputs `AI0..AI3` and outputs `AQ0..AQ1` (clamped to 0-100). Mission P8 "level control with a valve" is Structured Text only: the plant gives you the tank level as AI0 and you set the inlet valve with AQ0. An on/off valve passes the easy scenario but fails the hidden one, where the demand changes and the band shrinks to 50 ± 3; a proportional controller (`AQ0 := 25 + 10 * (50 - AI0)`) passes everything.

## Player experience (G1, G2)
- **Roadmap hub:** a big **Continue** button (first unlocked unfinished logic mission, then the CPU track, then the least-played other tab) and honest era cards: eras 4-6 now link to the AVR/ARM, PLC/robot/cluster and console/My Computer tabs with their star totals.
- **Feel:** solving or improving a mission plays a short jingle, bursts particles and shows a star banner (and vibrates on phones); a failed judge plays a low buzz; a repeat of the same result only plays a small blip. A 🔊/🔇 button in the header mutes it (saved in the save file). `prefers-reduced-motion` disables the particles. All ten judging tabs are wired (logic, CPU, contest, PLC, robot, AVR/ARM, cluster, console, graphics, My Computer).

## Demo reel (G3)
The roadmap hub opens with a live 16×16 screen: the bundled VM8 games (bounce, paddle, counter) are pre-run on the Classic-8 preset with the reference interpreter and replayed on a canvas, with cycles per frame shown. Respects `prefers-reduced-motion` (static frame). Buttons jump to "My console" and "My computer".

## Main menu (G4)
The home screen is one menu of 14 tiles (icon, name, one line, stars earned), grouped into Hardware, Software, Control and Make. There are no tab rows: inside a lab the header shows **☰ Menu** and the lab's name, and the phone's or browser's back button also returns to the menu. The roadmap of eras is a fold-out under the menu.

## Warm-up mission (G7)
`L1b` "NOT from NAND" sits between L1 (AND) and L2 (XOR from NAND): one NAND with both inputs tied (par 4). It comes with a lesson, a deep dive, a hint and a reference solution, and unlocks L2. Logic-lab missions still award two stars (solved, at or under par); the other tabs award three.

## Side missions (v2.43)
Nine optional "✦" missions branch off the main logic path, so the lab is deeper without lengthening the way through it: **L2b** XNOR from NAND, **L3b** half subtractor, **L5b** demultiplexer, **L7b** "10 or more" detector (drop the input that does not matter), **L7c** priority encoder with a valid bit, **L9b** Gray code to binary, **S1b** gated D latch, **B1a** 2-bit adder from a packed full adder, **B3b** one ALU slice. A side mission opens as soon as the mission it branches from is solved; none of them is required for the main path or for the "Logic complete" achievement (a new "Explorer of side paths" achievement asks for five). Each has a lesson, a deep dive, two hint levels, a recipe and a reference circuit whose cost equals its par (tests solve every one through the real UI).

### CPU side missions (v2.44)
Five more optional "✦" missions branch off the CPU track: **C2b** countdown (count down to zero with no CMP), **C2c** sum of 1 to N (the accumulator pattern), **C4b** count the 1 bits (SHR into the carry flag), **C5b** sum of an array (pointer plus accumulator), **C7b** greatest common divisor (Euclid by subtraction). They open when the mission they branch from is solved, never block the main path, and use the same three stars (correct, fast, lean). Each has a lesson, deep dive, hint, reference program and measured par. The "Explorer of side paths" achievement counts side missions from both labs (five).

### PLC side missions (v2.45)
Four optional "✦" PLC missions sit between the main ones: **P1b** two-hand safety control, **P2b** push-on / push-off button (the rising edge `^I0`), **P3b** flasher (two TON timers with SET/RST) and **P4b** stairwell light timer (a retriggerable timer). They are always open, marked with ✦ and a difficulty dot row, and their reference solutions earn three stars in both ladder logic and Structured Text. Tests compare each reference with an independent oracle written in plain JavaScript, not only with itself.

### Robot side missions (v2.46)
Four optional "✦" tracks for the line-following robot: **R1b** S-bend, **R2b** staircase (alternating 90° corners with short legs), **R4b** long gaps (150 mm, all sensors white) and **R5b** hairpin (a half circle of radius 150 mm; the finish bar is turned half a circle so the robot ends facing home). They run on both chips (AVR and ARM) with the usual hidden mirrored track; the same reference program solves all four with three stars, and a "just drive straight" program fails each one (checked by tests).

### Robustness and accessibility (v2.47)
- A damaged or hand-edited save is repaired on load/import instead of crashing the game (`App.sanitizeSave`).
- The circuit board is keyboard-operable: Tab to it, `[` `]` select a part, `e` a wire, arrows move, Enter flips a switch, `w` wires, Delete removes, `?` reads the keys aloud.
- Judged results are announced to screen readers; canvases have names. Not yet tested with a real screen reader.

### Sprite and picture painter (v2.48)
Under the CHIP-8 editor and the console's game editor there is a painter: draw an 8×N sprite and insert it as `DB` data, paint a whole 64×32 screen (it becomes a program that draws it), or paint a 16×16 picture for the VM8 console (it becomes PLOT code; the meter shows the 192-byte ROM budget). The generators are tested by running their output on the emulators.

### C for the AVR and the ARM (v2.50, v2.51)
The Machines tab can compile a small subset of **C** for the AVR **and the ARM** (Language → C; the same C file runs on both chips): `uint8_t` variables and arrays, `if`/`while`/`do`/`for`, functions with parameters, `PINB`/`PORTB`/`DDRB`, `MEM[i]` for the task data area, `#define`. The compiler (`src/cc.js`) shows the assembly it generated with your C lines as comments and where each variable lives, and the result goes through the same hidden-test judge as hand-written assembly. Every value is 8-bit and wraps at 256 (no promotion to `int`), recursion and pointers are not supported; the help page "C for AVR and ARM" lists the differences from real C. On the ARM `PINB` is `swi 2`, `PORTB = x` is `swi 1`, `DDRB` writes are ignored and `PORTB`/`DDRB` cannot be read back. Tested against a JavaScript oracle on random expressions and random programs (`tests/cc.test.js`).

### Tetris on the CHIP-8 (v2.49)
Pick "Tetris (game)" in the CHIP-8 tab and press play: pad 4/6 (Q/E) move, 5 (W) rotates, 8 (S) drops faster, 5 restarts after game over. The source is annotated assembly you can read and change (about 780 bytes). It is tested by running it: the picture must match the board after every tick of hundreds of random games.

## Profile and achievements (G5)
`src/profile.js` derives everything from the save: total stars (logic, CPU, AVR/ARM, PLC, robot, cluster, console, computer; contest and challenge counts as solved problems), six rank titles (Apprentice … Forge Master) and 17 achievements with automatic conditions. The roadmap hub shows a profile card with progress to the next rank and an achievement grid. New achievements are recorded in `save.ach` and announced with a toast; a save that already has progress is recorded silently the first time so nobody gets a flood of toasts.

## Daily challenge (G6)
`src/daily.js`: the problem of the day is a pure function of the local calendar date (each block of N days is a seeded shuffle of the N contest and assembler problems, so every problem appears once per block and never two days in a row). A full-score solve of *today's* problem records the day and extends the streak; the streak stays alive today and tomorrow. State lives in `save.daily`. The roadmap hub shows the card; the button opens the problem in the contest tab. Two achievements (daily player, 3-day streak).
Limits: it uses the device clock (no server), so it can be cheated by changing the date.

## Editing comforts (v2.39)
- **Undo / redo** in the logic lab: the ↶ / ↷ buttons under the board, or **Ctrl+Z** and **Ctrl+Y** (Ctrl+Shift+Z also redoes). 80 steps, per mission board; clearing the board can be undone.
- **Next mission** button and a *best result* bar after every solve.
- **?** opens the help from anywhere.
- **Circuit code**: under the board, “Share this circuit” gives a short text code (CFC1.…) you can paste to a friend; they load it on the same mission (undoable). Packed blocks are not shared yet.
- **Puzzle maker** (logic lab → free environment): write a truth table, pick the gates (all / NOT-AND-OR / NAND only) and a transistor limit, copy a `CFP1.…` code. A friend pastes it under "Solve a code", gets the board with the named inputs and outputs, and checks their circuit.
- **Progress card**: in the rank card, "Make a progress card" draws a 1080×1350 PNG (rank, stars, achievements; no name) you can save or share from a phone.
- **Class report** (rank card → research mode → "Class report"): choose several students' exported research files and get a comparison table (solved, hints, minutes) with a ⚠ on missions most of the class is stuck on, plus a CSV. Everything stays in the browser.
- **Calm mode** (⚙ menu): hides the daily challenge, streak, rank and achievement pop-ups.
- The header now has two rows: worlds + help / sound / language / ⚙ on top, and the tabs of the active world below. Open-all-missions, export, import and reset moved into the ⚙ menu.

## پایتون برای AVR و ARM (v2.52)
در تب ماشین‌ها کنار تراشه «زبان ← پایتون» را انتخاب کن. این یک پایتون کوچک است (نه MicroPython): `def`، `if/elif/else`، `while`، `for i in range(..)`، فهرست با اندازهٔ ثابت، `x, y = y, x`، `read()` و `write(x)`. همهٔ مقدارها عدد ۸ بیتی‌اند و در ۲۵۶ دور می‌زنند؛ اعشار، رشته و import ندارد. برنامه به همان درخت کامپایلر C تبدیل می‌شود، پس هر دو تراشه و اسمبلیِ نمایش‌داده‌شده مشترک است. فهرست کامل و تفاوت‌ها در راهنما («پایتون برای AVR و ARM»).
`tests/pyfuzz.test.js` برنامه‌های تصادفی پایتون را روی هر دو تراشه با یک اوراکل جاوااسکریپت مقایسه می‌کند.

## ساخت ریلیز در گیت‌هاب
ریلیز فقط وقتی ساخته می‌شود که **تگ** push کنی (push معمولی به `main` فقط سایت را منتشر می‌کند):
```bash
git tag v2.51.3
git push origin v2.51.3
```
یا در گیت‌هاب: Releases ← Draft a new release ← یک تگ تازه مثل `v2.51.3` بساز ← Publish.
`release.yml` تست‌ها را اجرا می‌کند و فایل `CPU-Forge-<tag>.html` را در ریلیز می‌گذارد. `android.yml` هم بعداً APK را به همان ریلیز اضافه می‌کند. پیشرفت هر دو در تب Actions دیده می‌شود.

## مقایسهٔ اسمبلی، C و پایتون (v2.53)
در تب ماشین‌ها، زیر مقایسهٔ AVR و ARM، جدولی هست که برای مأموریت و تراشهٔ انتخاب‌شده سه برنامهٔ مرجع را کنار هم می‌گذارد: خط، بایت، بدترین‌حالت چرخه و ستاره (هر سه با همان داور). زیر جدول، نسبت C و پایتون به اسمبلی نوشته می‌شود (همه «زبان ÷ اسمبلی»). دکمهٔ «کد فعلی من را به جدول اضافه کن» برنامهٔ خودت را با زبان فعلی (اسمبلی، C یا پایتون) می‌سنجد و ردیف جداگانه می‌سازد؛ اگر درست نباشد یا خطا داشته باشد، همان را با شماره خط می‌گوید. در M5 (ضرب) روی هر دو تراشه اسمبلی با دستور سخت‌افزاری بسیار کوتاه‌تر و سریع‌تر است و جدول همین درس را می‌نویسد. ماژول بدون DOM: `src/langcmp.js`.

## ربات با C و پایتون (v2.54)
در تب ربات، کنار «تراشه» گزینهٔ «زبان» (اسمبلی | C | پایتون) هست. حسگرها در C با `PINB` و در پایتون با `read()` خوانده می‌شوند و موتورها با `PORTB = m` یا `write(m)` فرمان می‌گیرند (همان بیت‌های اسمبلی). برنامه به اسمبلی ترجمه می‌شود و روی همان شبیه‌ساز و همان داور (مسیر دیده‌شده + قرینهٔ پنهان) اجرا می‌شود؛ ستاره‌ها برای هر تراشه و مسیر یکی‌اند، هر زبان متن خودش را جدا نگه می‌دارد. دکمهٔ «برنامهٔ نمونه» دنبال‌کنندهٔ خط با حافظهٔ «آخرین دیدن» را می‌گذارد؛ برای دو مسیر PWM نمونه نیست (حلقهٔ زمان‌بندی خودت را می‌خواهد). برنامهٔ نمونهٔ C و پایتون روی هر ۹ مسیر غیر PWM و هر دو تراشه سه ستاره می‌گیرد.

## مسیرهای سطح‌بالای ربات (v2.55)
سه مسیر اختیاری ✦ که با C و پایتون طبیعی‌اند (با اسمبلی هم حل می‌شوند):
- **R7b، فنجان ملایم (PWM ۳):** موج بلندتر ولی فنجان سخت‌گیرتر (حداکثر چرخش ۰٫۰۰۴ رادیان در هر گام). باید یک کنترل‌کنندهٔ تناسبی (P) با PWM بنویسی؛ بازهٔ مفید باریک است (نمونه: دورهٔ ۱۶ گام و اصلاح تا ۴ گام).
- **R8، شمردن نوارها:** سه نوار روی خط؛ پایان نوار سوم است. نوار را باید یک‌بار (لبهٔ بالارو) شمرد. دنبال‌کنندهٔ ساده پای نوار اول می‌ایستد و پیام «stopped before the finish» می‌گیرد.
- **R9، ناحیهٔ مدرسه:** بین نوار ۱ و ۲ محدودیت سرعت ۰٫۴۵ هست و بیرونش نه. نوارها را بشمار و دیوتی PWM را عوض کن: همه‌جا تند = رد می‌شوی (سرعت)، همه‌جا آهسته = برای ستارهٔ زمان دیر است.

برای R6 و R7 هم حالا «برنامهٔ نمونه» C و پایتون هست و برای R7b/R8/R9 مرجع زمان همان نمونهٔ C است که برای تراشه کامپایل می‌شود (فایل `src/robothl.js`). ستارهٔ زمانِ R6 حالا ۲ درصد تسامح دارد، چون فاز PWM زمان را یکی دو گام جابه‌جا می‌کند. نمونه‌ها روی هر دو تراشه و هر دو زبان سه ستاره می‌گیرند.

### v2.56 visual polish
Latin code inside Persian text is now isolated (`App.rich`), the empty result panel and the clipped CPU option are fixed, the logic-lab tutorial is one line with all steps one tap away, and on phones the brief is clamped so the board starts higher.

## License / مجوز
Apache License 2.0 — see `LICENSE` and `NOTICE`. / مجوز Apache 2.0؛ فایل‌های `LICENSE` و `NOTICE` را ببینید.

## Verification / اعتبارسنجی
See [`VERIFICATION.md`](VERIFICATION.md): the C and Python subsets are cross-checked against real **gcc** and **CPython** (`tests/realcheck.test.js`); the CPU simulators are not yet checked against an external emulator.

### v2.57 robot arena and phone layout
The robot arena canvas was squeezed into a square frame (the robot and track looked distorted). It is now drawn 16:9, full width, at 960×540. On phones the hint button is an icon beside the mission text and the logic board starts about 40 px higher.

### v2.57.1
Phone: tighter spacing above the logic board (it now starts about 85 px higher than in v2.55). The header shows the chip mark of the app icon (inline SVG) instead of the ⚙ emoji.

### v2.58.0 — ideas from similar games
What players of Turing Complete, Nand Game, Wokwi and Falstad praise or complain about (reviews, Hacker News and Tildes threads) led to three additions:
- **Share a circuit as a link:** in the logic lab, 🔗 «Copy link» gives an address ending in `#c=…`. Whoever opens it, at start-up or by pasting it into an already open tab, lands on that circuit (no install, no account). A mission that is still locked, or a damaged link, shows a message instead.
- **Colour-blind friendly signals** (⚙): live wires and lamps are solid, thick and orange; dead ones are dotted, thin and blue, so the value never depends on colour alone.
- **«I already know this»:** a brand-new player can open every mission from the first screen; stars still count.

### v2.59.0 — select, move, copy and paste several parts
Logic lab: drag a box on empty space (mouse) or Shift/Ctrl+click to select several parts; drag any selected part to move the whole group; Ctrl+C / Ctrl+V pastes a copy with the wires between the copied parts; Delete removes the group (parts that belong to a mission stay); Ctrl+A selects all; Esc clears; undo covers all of it. A mission keeps its own inputs, outputs and clock, so those are not pasted into a mission. On touch screens dragging empty space still pans the board.

### v2.59.1 — mission list status at a glance
Taken from Nand Game (cleared levels green, working ones blue): in the logic and CPU mission lists a mission with every star has a green edge, a solved one a blue edge, an open one none, a locked one is dimmed. The stars stay, so the meaning never depends on colour alone.

### v2.60.0 — a gentler climb (difficulty standardised)
Measured the size of every main-path mission's reference solution (parts wired by hand) and smoothed the steepest steps with four new main-path stepping stones, each with a lesson, deep dive, hint and solution:
- **L1c** AND from NAND and **L1d** OR from NAND (before XOR from NAND, which was 4x bigger than the mission before it).
- **L7d** Are the two numbers equal? (before the 2-bit comparator, which needs 10 parts).
- **B2b** 4-bit incrementer (before the counter, which was 14 parts after a 4-part mission).
Saves keep working: L2 and B3 still open as before (`Missions.AFTER`), so nothing that was open becomes locked. A test (`tests/difficulty.test.js`) now fails if a main-path logic mission is more than 3.5x bigger than the one before it. One accepted exception is listed in the test: B5 (RAM).

### v2.61.0 — PLC: a first timer before the traffic light
The PLC main path jumped from a 2-line reference (P2) to an 11-line one (P3, the first timer and a state machine). New main-path mission **P2c "Delayed start"**: a beacon lights only after a button has been held for 2 s in a row, and letting go resets the count. It is the smallest possible `TON` exercise, with a hint, an independent test oracle and wrong-program checks (`Q0 = I0` and a 1.9 s timer fail). The judge's ±1-scan timer tolerance is unchanged. Nothing becomes locked for existing saves (PLC missions are not gated).

### v2.61.1 — PLC on a phone: lamps and buttons together, Judge closer
On a phone the PLC inputs (buttons) and outputs (lamps) were far apart and the Judge button was a long scroll above the machine. Now the I/O block comes first in the simulator panel with its headings and items aligned on the same side, the control buttons are compact (about two rows instead of five), and the editor is shorter on phones, so Judge is about 110 px above the inputs instead of about 270 px. Desktop is unchanged.

### v2.62.0 — guided tours for every lab
The guided tour used to exist only for the Logic Lab and the CPU lab. Now every lab that has a task has one: **PLC, Robot, Machines, Security challenges, Contest, Console, CHIP-8, Cluster and Computer**. The first time you open a lab a one-line banner offers "Take the tour" or "No thanks" (remembered per lab). Each tour is 5 to 8 steps that highlight the real controls: where to write code, how to compile and step, what the lamps and stars mean. The help (❓) lists a tour for every lab and switches to the right tab. A new UI test walks every tour in both languages and fails if any step cannot find its target.

### v2.62.1 — proper release pages
The GitHub release pages only said "Full Changelog". Now each release carries notes taken from the README's version section, a download table (what each file is), a licence line, the **source zip** (it was built but never attached) and an APK with the version in its name (`CPU-Forge-vX.Y.Z-debug.apk` instead of the same `app-debug.apk` every time). To fix the page of an existing tag, run the "Release (web file)" workflow by hand and give it the tag. `tools/release-notes.js` makes the notes and `CHANGELOG.md` (`node tools/release-notes.js --changelog > CHANGELOG.md`); a test fails if `CHANGELOG.md` is behind the version.

### v2.63.0 — phone touch pass
Measured on an iPhone 13 and a 360×640 phone across every tab: no sideways page scroll (good), but checkboxes were 13 px, collapsible headings 20 px high, and the CPU block diagram was scaled down until its labels were 5–7 px. Now: checkboxes are 22 px with a ≥ 40 px row (the instruction table rows too), headings are 40 px high, the two deliberately compact ones (the "more…" link and the tutorial list) keep their size but get a larger tap area, and the CPU diagram scrolls sideways at a readable size (smallest label 9.5 px, was 5.6 px) starting from its left edge. A new test (`tests/ui/touch.js`) keeps these floors on both phone sizes.

### v2.64.0 — tap-to-wire for phones
On a phone the connection dots hide under the finger while dragging a wire. Now you can also **tap the output dot, then tap the target**: the picked dot glows, every input dot you can reach grows and pulses, and a tap on an input dot (or on the part itself, which uses its first free input) makes the wire. Tapping the same dot again, empty space or Esc cancels; a taken input is replaced like a dragged wire. Dragging works exactly as before. A new UI test builds a four-wire circuit with taps only, on an iPhone viewport with real touch taps.

### v2.65.0 — Update awareness / آگاهی از نسخهٔ تازه
- **EN:** when the web app downloads a new version in the background, a bar says so and offers *Reload now* / *Later* (your progress is kept; the bar never appears on the very first install). ⚙ → *Check for updates* asks GitHub for the latest release **only when you press it** (nothing runs in the background) and links to the download. The game now asks the browser for persistent storage once you have earned a star, so idle-site cleanup (Safari) is less likely to erase progress. Fixed: the settings popover could widen the whole page on phones.
- **FA:** وقتی وب‌اپ نسخهٔ تازه را در پس‌زمینه گرفت، نواری می‌گوید و «همین الان / بعداً» می‌دهد (پیشرفتت می‌ماند؛ در اولین نصب نشان داده نمی‌شود). ⚙ ← «بررسی نسخهٔ تازه» فقط وقتی دکمه را بزنی از GitHub آخرین ریلیز را می‌پرسد (چیزی در پس‌زمینه اجرا نمی‌شود) و لینک دانلود می‌دهد. بعد از گرفتن اولین ستاره، بازی از مرورگر «ذخیرهٔ ماندگار» می‌خواهد تا پاک‌سازی سایت‌های بی‌استفاده (Safari) پیشرفت را نبرد. رفع شد: منوی تنظیمات روی گوشی می‌توانست کل صفحه را پهن کند.

### v2.66.0 — Select mode for touch screens / حالت انتخاب برای صفحهٔ لمسی
- **EN:** the logic lab has a **☑ Select** button. While it is on, tapping a part adds it to (or removes it from) the group and dragging a finger over empty space draws a selection box, so group move, copy/paste and delete now work on phones too. Tap the button again to go back to normal (dragging empty space pans the board). Release workflow: if the signed-APK step fails (for example a wrong secret) the debug APK is still attached and a warning explains what happened.
- **FA:** در آزمایشگاه منطق دکمهٔ **☑ انتخاب** هست. تا وقتی روشن است، زدن روی هر قطعه آن را به گروه اضافه یا از آن حذف می‌کند و کشیدن انگشت روی فضای خالی کادر انتخاب می‌کشد؛ پس جابه‌جایی گروهی، کپی/paste و حذف روی گوشی هم کار می‌کند. برای برگشت دوباره دکمه را بزن (کشیدن فضای خالی دوباره تخته را جابه‌جا می‌کند). در ساخت ریلیز: اگر مرحلهٔ APK امضاشده شکست بخورد (مثلاً secret اشتباه)، APK دیباگ باز هم ضمیمه می‌شود و یک هشدار دلیلش را می‌گوید.

### v2.66.1 — Difficulty guard for robot and machine tasks / نگهبان سختی برای ربات و ماشین‌ها
- **EN:** measured the size of the reference solutions of all robot tasks (AVR and ARM) and the six machine tasks. The nine line-following tracks share one reference program, so their difficulty is the track, not the code; machine references are 6 to 14 lines with no jump. One real outlier is recorded: R7b on ARM (109 lines after 48) because its reference is the compiled C example. A new test fails if any robot or machine reference jumps by more than 2.1x / 2.5x. No task was changed.
- **FA:** اندازهٔ برنامهٔ مرجع همهٔ مأموریت‌های ربات (AVR و ARM) و شش مأموریت ماشین اندازه گرفته شد. نُه مسیر خط‌دنبال‌کن یک برنامهٔ مرجع مشترک دارند، پس سختی‌شان در خود مسیر است نه حجم کد؛ مرجع ماشین‌ها بین ۶ تا ۱۴ خط است و جهشی ندارد. یک استثنای واقعی ثبت شد: R7b روی ARM (۱۰۹ خط بعد از ۴۸) چون مرجعش مثال C کامپایل‌شده است. تست تازه شکست می‌خورد اگر مرجع ربات یا ماشین بیش از ۲٫۱ یا ۲٫۵ برابر جهش کند. هیچ مأموریتی عوض نشد.

### v2.66.2 — Plainer first missions / توضیح روشن‌تر برای مأموریت‌های اول
- **EN:** read the first logic missions as a newcomer would. L1 now says "AND gate" instead of "a gate"; the NAND lesson (L1b) now defines NAND (an AND followed by a NOT) before using it; the "universal" note in L2 now says what universal means. Text only, no mission changed. This was a read-through, not a test with real beginners.
- **FA:** مأموریت‌های اول منطق را از دید یک تازه‌کار خواندم. در L1 حالا «گیت AND» نوشته شده نه «یک گیت»؛ درس NAND (L1b) پیش از استفاده، NAND را تعریف می‌کند (AND و بعد NOT)؛ و جملهٔ «جامع» در L2 معنایش را می‌گوید. فقط متن عوض شد و هیچ مأموریتی تغییر نکرد. این یک مرور بود، نه آزمایش با تازه‌کار واقعی.

### v2.66.3 — CPU lessons: define "port", no forward references / درس‌های CPU: تعریف «پورت»، بدون اشارهٔ پیش‌رو
- **EN:** second read-through, this time the CPU lessons. C1 now says what a *port* is (IN takes the next value from the input port, OUT sends one to the output port) before the brief uses the word. The side mission C2c ("sum 1 to N") pointed at C3, which a player may not have reached yet; it now points at C2b, and its remark about the N(N+1)/2 formula no longer uses "MUL and shifts" before they are introduced. Text only. Still a read-through, not a test with real beginners; C4 to C10 were not read in detail.
- **FA:** مرور دوم، این بار درس‌های CPU. در C1 حالا پیش از آنکه مأموریت کلمهٔ *پورت* را بیاورد، گفته می‌شود پورت چیست (IN مقدار بعدی را از پورت ورودی می‌گیرد و OUT یکی را به پورت خروجی می‌فرستد). مأموریت فرعی C2c («جمع ۱ تا N») به C3 اشاره می‌کرد که ممکن است بازیکن هنوز نرسیده باشد؛ حالا به C2b اشاره می‌کند و جملهٔ فرمول N(N+1)/2 دیگر پیش از معرفی از «MUL و شیفت» حرف نمی‌زند. فقط متن. هنوز مرور است نه آزمایش با تازه‌کار واقعی؛ C4 تا C10 را با دقت نخواندم.

### v2.66.4 — CPU lessons C4b and C9 explain their own words / درس‌های C4b و C9 اصطلاح‌هایشان را توضیح می‌دهند
- **EN:** third read-through (C4 to C10). C4b used JC / JNC in the brief and never said what they do; the lesson now does (jump if the carry flag is 1 / 0). C9 used "immediate field" without a definition; it now says it is the part of an instruction that holds a number written inside it, with LDI R0, 5 as the example. C4, C5, C5b, C6, C7, C7b, C8 and C10 were read and needed no change. Text only. A read-through, not a test with real beginners.
- **FA:** مرور سوم (C4 تا C10). C4b در مأموریت JC / JNC را آورده بود ولی هیچ‌جا نگفته بود چه می‌کنند؛ حالا درس می‌گوید (پرش اگر پرچم نقلی ۱ / ۰ باشد). C9 «فیلد immediate» را بی‌تعریف به کار برده بود؛ حالا می‌گوید بخشی از دستور است که عددی را داخل خودش نگه می‌دارد، با مثال LDI R0, 5. C4 و C5 و C5b و C6 و C7 و C7b و C8 و C10 خوانده شدند و تغییری لازم نداشتند. فقط متن. مرور است، نه آزمایش با تازه‌کار واقعی.

### v2.66.5 — Full adder lesson names its signals / درس تمام‌جمع‌کننده نام سیگنال‌ها را می‌گوید
- **EN:** fourth read-through (logic missions after L2). The full-adder lesson (L4) used Cin and later missions use Cout, but no lesson said what they stand for; it now says Cin is the carry coming in and Cout the carry handed to the next column, next to the sum bit S. A scan for lessons pointing at missions the player has not reached yet found none in the logic or CPU lists. Not read in detail: L5 to L9b, S-series beyond a skim, B3 onward. Text only; a read-through, not a test with real beginners.
- **FA:** مرور چهارم (مأموریت‌های منطق بعد از L2). درس تمام‌جمع‌کننده (L4) از Cin استفاده می‌کرد و مأموریت‌های بعدی از Cout، ولی هیچ درسی نگفته بود این‌ها چیستند؛ حالا می‌گوید Cin رقم نقلی ورودی است و Cout رقمی که به ستون بعد می‌رسد، کنار بیت مجموع S. یک بررسی خودکار برای درس‌هایی که به مأموریتی اشاره کنند که بازیکن هنوز نرسیده، در فهرست منطق و CPU چیزی پیدا نکرد. با دقت نخوانده‌ام: L5 تا L9b، سری S جز مرور سریع، و B3 به بعد. فقط متن؛ مرور است، نه آزمایش با تازه‌کار واقعی.

### v2.67.0 — English is the default language / زبان پیش‌فرض انگلیسی است
- **EN:** new players now start in English. Add `?lang=fa` to the link to open the Persian version (and `?lang=en` for English); the **EN / فا** button still switches and your choice is remembered. Players who already chose or used Persian keep Persian: a saved language always wins over the default. The page itself starts left-to-right until Persian is chosen. The UI tests open the game with `?lang=fa` because they were written against the Persian text; a new test checks the default, the parameter and the saved choice.
- **FA:** بازیکن تازه حالا با زبان انگلیسی شروع می‌کند. برای نسخهٔ فارسی `?lang=fa` را به انتهای لینک اضافه کن (و `?lang=en` برای انگلیسی)؛ دکمهٔ **EN / فا** هنوز زبان را عوض می‌کند و انتخابت یادآوری می‌شود. بازیکنانی که قبلاً فارسی را انتخاب کرده یا با آن بازی کرده‌اند فارسی می‌مانند، چون زبان ذخیره‌شده همیشه از پیش‌فرض مهم‌تر است. صفحه تا وقتی فارسی انتخاب نشده چپ‌به‌راست باز می‌شود. تست‌های رابط بازی را با `?lang=fa` باز می‌کنند چون برای متن فارسی نوشته شده‌اند؛ یک تست تازه پیش‌فرض، پارامتر و انتخاب ذخیره‌شده را می‌سنجد.

### v2.92.0 — Code with pictures, for first-time programmers / کدنویسی با نماد برای کودکان و تازه‌کارها

- A new game in the Software section: tap picture buttons to program a little robot. No typing.
- 18 levels in four chapters: one step after another, repeat, "my command" (functions), and "if / until done".
- Stars for short programs, a hint and one answer for every level, and the same program shown as Python-like text.

- بازی تازه در بخش نرم‌افزار: با زدن دکمه‌های تصویری به یک ربات کوچک برنامه می‌دهی؛ تایپ لازم نیست.
- ۱۸ مرحله در چهار فصل: قدم‌به‌قدم، تکرار، «دستور خودم» (تابع) و «اگر / تا تمام شود».
- ستاره برای برنامهٔ کوتاه، راهنمایی و یک جواب برای هر مرحله، و نمایش همان برنامه به شکل متنِ شبیه پایتون.

### v2.91.2 — Help fits the phone, Maze Bot has sound, Persian digits / راهنما روی گوشی، صدای Maze Bot و رقم‌های فارسی

- On a phone the help topics are now one scrolling row, so the text gets most of the window.
- Help text updated: "Export" and "Open all missions" are in ⚙ Settings; labs are called by their menu names.
- Maze Bot makes sounds (dot, win, caught).
- Persian mode shows Persian digits in scores, streak, parts built and lesson numbers; hex values stay `0x…`.

- روی گوشی، موضوع‌های راهنما حالا در یک ردیف کشویی‌اند و متن بیشترِ پنجره را دارد.
- متن راهنما به‌روز شد: «خروجی» و «باز کردن همهٔ مأموریت‌ها» در ⚙ تنظیمات‌اند و آزمایشگاه‌ها با نام منو آمده‌اند.
- بازی Maze Bot صدا دارد (نقطه، بردن، گیر افتادن).
- در حالت فارسی امتیاز، رشتهٔ روزها، قطعه‌های ساخته‌شده و شمارهٔ درس‌ها با رقم فارسی است؛ عددهای هگز `0x…` می‌مانند.

### v2.91.1 — CHIP-8 sound / صدای CHIP-8

- The CHIP-8 sound timer now beeps; River Patrol makes a sound when you fire, hit, take fuel and crash. The sound switch in ⚙ silences it.

- زمان‌سنج صدای CHIP-8 حالا بوق می‌زند؛ «گشت رودخانه» هنگام شلیک، اصابت، سوخت‌گیری و سقوط صدا دارد. کلید صدا در ⚙ خاموشش می‌کند.

### v2.91.0 — River Patrol / گشت رودخانه

- New CHIP-8 game in the style of the classic river shooters, with our own name and art: fly up a winding river, shoot boats, refuel from rafts.
- Its full assembly source is in the editor: read it, change it, press Assemble & run.

- بازی تازهٔ CHIP-8 به سبک بازی‌های قدیمی رودخانه، با نام و طراحی خودمان: روی رودخانهٔ پرپیچ پرواز کن، قایق‌ها را بزن و از کلک سوخت بگیر.
- کد کامل اسمبلی آن در ویرایشگر است: بخوان، تغییرش بده و «اسمبل و اجرا» را بزن.

### v2.90.4 — Tidier lab tops / بالای صفحه مرتب‌تر

- "About this lab", the assembly school hint and the tour offer share one row instead of three.
- No more empty headings before a program runs (AVR/ARM memory and listing, PLC ladder diagram).
- The CPU instruction table no longer sticks out on a 390 px phone.

- «این بخش چیست؟»، راهنمای کارگاه اسمبلی و پیشنهاد تور در یک ردیف آمدند، نه سه ردیف.
- پیش از اجرای برنامه دیگر عنوان خالی دیده نمی‌شود (حافظه و فهرست در AVR/ARM، نمودار نردبانی در PLC).
- جدول دستورهای CPU دیگر روی گوشی ۳۹۰ پیکسلی از صفحه بیرون نمی‌زند.

### v2.90.3 — Laptop screens / نمای لپ‌تاپ

- Logic Lab on wide screens: the mission text moved to the side column, so the board and the Check button fit on a laptop screen without scrolling.
- Shorter code editors on low screens (PLC, robot, AVR/ARM), so the run buttons are closer.

- آزمایشگاه منطق در صفحه‌های پهن: متن مأموریت به ستون کناری رفت تا بوم و دکمهٔ «بررسی» روی لپ‌تاپ بدون پیمایش دیده شوند.
- ویرایشگر کد در صفحه‌های کوتاه کوچک‌تر شد (PLC، ربات، AVR/ARM) تا دکمه‌های اجرا نزدیک‌تر باشند.

### v2.90.2 — Persian screens read correctly / صفحه‌های فارسی درست خوانده می‌شوند

- Fixed: number lists and symbol lines on Persian screens could appear in reverse order (cluster inputs/outputs and others).
- Robot and machine judge messages are now in Persian; syntax help for PLC, cluster and robot lists one item per line.
- The robot signal chart is no longer stretched or clipped on phones; keyboard-only hints are hidden on touch screens.

- رفع شد: در صفحه‌های فارسی فهرست عددها و خط‌های دارای نماد گاهی برعکس دیده می‌شدند (ورودی و خروجی خوشهٔ هسته‌ها و چند جای دیگر).
- پیام‌های داور ربات و ماشین فارسی شدند؛ راهنمای دستورهای PLC، خوشه و ربات هر مورد را در یک خط نشان می‌دهد.
- نمودار سیگنال ربات روی گوشی دیگر کشیده یا بریده نمی‌شود؛ راهنمای مخصوص صفحه‌کلید روی صفحهٔ لمسی پنهان است.

### v2.90.1 — Line numbers on examples / شمارهٔ خط در نمونه‌ها

**English**
- Code that is only shown (examples in both schools, the help, program listings) now has line numbers too.

**فارسی**
- کدهایی که فقط نمایش داده می‌شوند (نمونه‌های هر دو آموزش، راهنما و فهرست برنامه‌ها) هم شمارهٔ خط دارند.

### v2.90.0 — Python and C school / آموزش پایتون و C

**English**
- A new school in the Software world: Python or C from zero, nine short lessons and two races.
- Every example runs one line at a time, with the variables shown as they change; the assembly the chip really runs is one tap away.
- Both languages share the same exercises, so you can switch and compare. Programs run on the simulated 8-bit chip (numbers 0 to 255).

**فارسی**
- آموزش تازه در دنیای نرم‌افزار: پایتون یا C از صفر، با ۹ درس کوتاه و ۲ مسابقه.
- هر نمونه خط‌به‌خط اجرا می‌شود و تغییر متغیرها را می‌بینی؛ اسمبلی‌ای که تراشه واقعاً اجرا می‌کند هم با یک لمس دیده می‌شود.
- تمرین‌های دو زبان یکی است و می‌توانی جابه‌جا شوی و مقایسه کنی. برنامه‌ها روی تراشهٔ ۸ بیتیِ شبیه‌سازی‌شده اجرا می‌شوند (عدد ۰ تا ۲۵۵).

### v2.89.0 — Line numbers and clearer errors / شمارهٔ خط و پیام خطای روشن‌تر
- **EN:** every code box now has line numbers, and wrong lines turn red.
  - Errors are listed one per row with the line of code next to them. Tap "Line 3" to jump there.
  - Assembly, PLC and CHIP-8 errors are now in Persian when the game is in Persian.
- **FA:** همهٔ ویرایشگرهای کد حالا شمارهٔ خط دارند و خط‌های اشتباه قرمز می‌شوند.
  - خطاها هر کدام در یک ردیف و همراه همان خطِ کد نشان داده می‌شوند. با لمس «خط ۳» به همان‌جا می‌روید.
  - خطاهای اسمبلی، PLC و CHIP-8 در حالت فارسی دیگر انگلیسی نیستند.

### v2.88.4 — Phone screen fixes / رفع اشکال‌های نمای گوشی
- **EN:** every lab was checked at phone sizes for buttons that stick out or cannot be reached.
  - The settings menu now scrolls: on a short screen export, import and reset progress were below the edge.
  - "Compare" in the contest no longer sticks out, and long choices in the CPU and computer labs are no longer cut off.
- **FA:** همهٔ بخش‌ها در اندازهٔ گوشی برای دکمه‌های بیرون‌زده یا دور از دسترس بررسی شدند.
  - منوی تنظیمات حالا اسکرول می‌شود: در صفحهٔ کوتاه، خروجی، ورودی و پاک‌کردن پیشرفت زیر لبهٔ صفحه می‌ماندند.
  - دکمهٔ «مقایسه» در مسابقه دیگر بیرون نمی‌زند و گزینه‌های بلند در بخش CPU و ساخت کامپیوتر بریده نمی‌شوند.

### v2.88.3 — Handheld console on phones / کنسول دستی در گوشی
- **EN:** in "My console" the arrow keys and the red button no longer stick out of the handheld device or hide under the buttons below it.
- **FA:** در «کنسول من» دکمه‌های جهت و دکمهٔ قرمز دیگر از بدنهٔ دستگاه بیرون نمی‌زنند و زیر دکمه‌های پایین پنهان نمی‌شوند.

### v2.88.2 — A new app icon / آیکون تازهٔ برنامه
- **EN:** a new icon: a chip with a logic gate on blue. The Android app no longer cuts off the edges of the icon, and draws it sharply at every screen density.
- **FA:** آیکون تازه: تراشه با گیت منطقی روی زمینهٔ آبی. در برنامهٔ اندروید دیگر لبه‌های آیکون بریده نمی‌شود و روی هر صفحه‌ای واضح دیده می‌شود.

### v2.88.1 — A way in for newcomers / راهی برای تازه‌واردها
- **EN:** labs that need assembly (CPU design, challenges, contests, Find the fault, CPU games, graphics, console) now show a link "New to assembly? Start here". It goes away after three lessons of the Assembly school.
- **FA:** بخش‌هایی که اسمبلی می‌خواهند (طراحی پردازنده، چالش‌ها، مسابقه، خرابی‌یابی، بازی‌های CPU، گرافیک، کنسول) حالا لینک «اسمبلی بلد نیستی؟ از اینجا شروع کن» دارند. بعد از سه درسِ آموزش اسمبلی برداشته می‌شود.

### v2.88.0 — Assembly school / آموزش اسمبلی
- **EN:** a new lab (🎓, first in the software group) that teaches assembly from zero on the game's Classic 8-bit CPU.
  - Ten short lessons: registers, input, adding, copying, jumps, comparing, loops, memory, lists, functions.
  - Each has an example you run one line at a time, watching registers, flags, memory and output, and an exercise checked on several inputs. You can step through your own program too.
  - Three races at the end give more stars for shorter programs.
  - Tests: `tests/asmschool.test.js`, `tests/ui/asmschool.js`.
- **FA:** آزمایشگاه تازه (🎓، اولِ بخش نرم‌افزار) که اسمبلی را از صفر روی پردازندهٔ کلاسیک ۸ بیتیِ بازی یاد می‌دهد.
  - ده درس کوتاه: رجیستر، ورودی، جمع و تفریق، کپی، پرش، مقایسه، حلقه، حافظه، فهرست، تابع.
  - هر درس نمونه‌ای دارد که خط‌به‌خط اجرا می‌کنی و رجیسترها، پرچم‌ها، حافظه و خروجی را می‌بینی، و تمرینی که با چند ورودی بررسی می‌شود. برنامهٔ خودت را هم می‌توانی گام‌به‌گام ببینی.
  - سه مسابقه در آخر، به برنامهٔ کوتاه‌تر ستارهٔ بیشتر می‌دهند.
  - تست: `tests/asmschool.test.js` و `tests/ui/asmschool.js`.

### v2.87.2 — Code keys speak every language / کلیدها برای همهٔ زبان‌ها
- **EN:** the phone key bar now suggests the right words in CHIP-8, the core cluster, the VM8 console, graphics, CPU games, contests (assembly and Mini) and challenges. Before, these showed a general list that did not match. In the CPU editors it offers the instructions of your own CPU design.
- **FA:** نوار کلید گوشی حالا در CHIP-8، خوشهٔ هسته‌ها، کنسول VM8، گرافیک، بازی‌های CPU، مسابقه (اسمبلی و Mini) و چالش‌ها کلمه‌های درست را پیشنهاد می‌دهد. پیش‌تر فهرستی کلی نشان می‌داد که با زبان آن بخش جور نبود. در ویرایشگرهای پردازنده، دستورهای پردازندهٔ خودت را می‌دهد.

### v2.87.1 — PLC code keys / کلیدهای PLC
- **EN:** the phone key bar now has the right keys for PLC rungs (`= & | ! ( ) ^`) and offers `I0`, `Q0`, `SET`, `TON`. It used to show instruction-list words that the game does not use.
- **FA:** نوار کلید گوشی در برنامه‌های PLC حالا کلیدهای درست دارد (`= & | ! ( ) ^`) و `I0`، `Q0`، `SET` و `TON` را پیشنهاد می‌دهد. پیش‌تر کلمه‌هایی نشان می‌داد که بازی استفاده نمی‌کند.

### v2.87.0 — Find the fault / خرابی را پیدا کن
- **EN:** a new lab (🐞, software group) with 11 broken programs: PLC ladder logic, AVR and ARM assembly, and the robot.
  - Each has one planted mistake. You see what it should do and what goes wrong, then fix it.
  - The same judges as the other labs check it. Changing little earns three stars; rewriting earns fewer.
  - A hint, a reset to the broken version, and the fixed program on request.
  - Tests: `tests/bughunt.test.js`, `tests/ui/bughunt.js`.
- **FA:** آزمایشگاه تازه (🐞، بخش نرم‌افزار) با ۱۱ برنامهٔ خراب: PLC، اسمبلی AVR و ARM، و ربات.
  - در هر کدام یک اشتباه کاشته شده. می‌بینی باید چه کند و چه چیزی خراب است، بعد درستش می‌کنی.
  - همان داورِ آزمایشگاه‌های دیگر بررسی می‌کند. تغییر کم سه ستاره دارد و بازنویسی کمتر.
  - راهنمایی، برگشت به نسخهٔ خراب، و برنامهٔ درست‌شده در صورت درخواست.
  - تست: `tests/bughunt.test.js` و `tests/ui/bughunt.js`.

### v2.86.0 — Build your own computer / کامپیوتر خودت را بساز
- **EN:** a story path on the main menu that ties the missions together.
  - Seven chapters: gate chips, adder, selector and checker, memory and clock, ALU and RAM, processor, screen and a game. They hold every required logic and CPU mission, in the normal order.
  - A computer board gains a part when a chapter is finished. One button opens the next mission.
  - Progress you already have counts.
  - Tests: `tests/story.test.js`, `tests/ui/story.js`.
- **FA:** مسیر داستانی در منوی اصلی که مأموریت‌ها را به هم وصل می‌کند.
  - هفت فصل: تراشه‌های گیت، جمع‌کننده، انتخاب‌گر و مقایسه‌گر، حافظه و ساعت، ALU و RAM، پردازنده، نمایشگر و بازی. همهٔ مأموریت‌های اصلی منطق و پردازنده را به همان ترتیب همیشگی دارند.
  - با تمام‌شدن هر فصل قطعه‌ای روی برد کامپیوتر می‌نشیند. یک دکمه مأموریت بعدی را باز می‌کند.
  - پیشرفتی که از قبل داری حساب می‌شود.
  - تست: `tests/story.test.js` و `tests/ui/story.js`.

### v2.85.0 — Code keys for phones / کلیدهای کدنویسی روی گوشی
- **EN:** writing code on a touch screen is easier.
  - A bar appears above the keyboard in every code editor: brackets and symbols for that language, cursor left and right, undo, indent, new line, and ✕ to hide it.
  - It suggests words as you type (instructions, registers, keywords, your own labels and variables) and offers ready `if` / `for` / `while` blocks.
  - Enter keeps the indentation. Phone auto-capitals and autocorrect are turned off in code editors.
  - Quick circuit now lasts 2 minutes; the stars are at 15, 45 and 90 points.
  - Tests: `tests/codekeys.test.js`, `tests/ui/codekeys.js` (emulated touch screen; not yet tried with a real on-screen keyboard).
- **FA:** نوشتن کد روی صفحهٔ لمسی آسان‌تر شد.
  - در همهٔ ویرایشگرهای کد نواری بالای صفحه‌کلید می‌آید: پرانتزها و نشانه‌های همان زبان، حرکت مکان‌نما، برگرداندن، تورفتگی، خط تازه و ✕ برای بستن.
  - هنگام تایپ کلمه پیشنهاد می‌دهد (دستورها، رجیسترها، کلمه‌های زبان، برچسب‌ها و متغیرهای خودت) و قالب آمادهٔ `if` / `for` / `while` دارد.
  - دکمهٔ Enter تورفتگی را نگه می‌دارد. حروف بزرگ خودکار و تصحیح خودکار گوشی در ویرایشگر کد خاموش است.
  - «مدار سریع» حالا ۲ دقیقه است؛ ستاره‌ها در ۱۵، ۴۵ و ۹۰ امتیاز.
  - تست: `tests/codekeys.test.js` و `tests/ui/codekeys.js` (شبیه‌سازی لمس؛ با صفحه‌کلید واقعی گوشی هنوز امتحان نشده).

### v2.84.0 — Quick circuit / مدار سریع
- **EN:** a new 60-second game on the menu.
  - Read a small gate circuit and tap 0 or 1. A streak brings bigger circuits (up to three gates) and more points.
  - A wrong answer costs 3 seconds. The best score and up to three stars are saved. Keys 0 and 1 work too.
  - Tests: `tests/quick.test.js`, `tests/ui/quick.js`. Not tried on a real phone; the star limits are a first guess.
- **FA:** بازی تازهٔ ۶۰ ثانیه‌ای در منو.
  - یک مدار کوچک را بخوان و ۰ یا ۱ بزن. پاسخ‌های درستِ پشت‌سرهم مدار بزرگ‌تر (تا سه گیت) و امتیاز بیشتر می‌آورد.
  - پاسخ غلط ۳ ثانیه کم می‌کند. رکورد و تا سه ستاره ذخیره می‌شود. کلیدهای ۰ و ۱ هم کار می‌کنند.
  - تست: `tests/quick.test.js` و `tests/ui/quick.js`. روی گوشی واقعی امتحان نشده و مرز ستاره‌ها حدس اولیه است.

### v2.83.0 — Accessibility, privacy and safety basics / دسترس‌پذیری، حریم خصوصی و امنیت
- **EN:** a review against common standards (WCAG 2.2 basics, PWA).
  - Code editors, lists and tick boxes have names for screen readers, and each screen has one main heading.
  - Cream theme: low-contrast text is darker, and lamps keep their colours ("Y = 1" was unreadable).
  - The web manifest says English, like the game's default.
  - A Content-Security-Policy, plus `PRIVACY.md` and `SECURITY.md`.
  - Tests: `tests/ui/standards.js`. No screen reader or real phone was tried; this is not a full WCAG audit.
- **FA:** بازبینی با استانداردهای رایج (پایه‌های WCAG 2.2 و PWA).
  - ویرایشگرهای کد، فهرست‌ها و خانه‌های تیک برای صفحه‌خوان اسم دارند و هر صفحه یک عنوان اصلی دارد.
  - تم روشن: متن‌های کم‌کنتراست پررنگ‌تر شدند و چراغ‌ها رنگ خود را دارند («Y = 1» خوانده نمی‌شد).
  - مشخصات نصب وب، مثل پیش‌فرض بازی، انگلیسی است.
  - سیاست امنیت محتوا (CSP) و سندهای `PRIVACY.md` و `SECURITY.md`.
  - تست: `tests/ui/standards.js`. با صفحه‌خوان و گوشی واقعی امتحان نشده و ممیزی کامل WCAG نیست.

### v2.82.0 — Sound and language in ⚙ / صدا و زبان در تنظیمات
- **EN:** the header is shorter.
  - Sound is a tick box in ⚙.
  - The language button stays in the header on the main menu; inside a lab it is in ⚙.
  - Tests: `tests/ui/header.js`, `tests/ui/juice.js`. Not checked on a real phone.
- **FA:** سربرگ خلوت‌تر شد.
  - صدا یک گزینه در ⚙ است.
  - دکمهٔ زبان در منوی اصلی در سربرگ می‌ماند؛ داخل بخش‌ها در ⚙ است.
  - تست: `tests/ui/header.js` و `tests/ui/juice.js`. روی گوشی واقعی بررسی نشده.

### v2.81.0 — Every lab fits the phone / همهٔ بخش‌ها در اندازهٔ گوشی
- **EN:** fixes from a pass over all 13 labs on a narrow screen.
  - On a phone the header inside a lab is one row: ☰, the lab's name, help and ⚙. Sound and language are in the main menu.
  - Contest problem cards were about 220 px tall; they are one line again.
  - Sprite editor pixels were stretched to 22×40; they are square.
  - Texts that still said "Console tab" or "CPU tab" name the lab instead.
  - Tests: `tests/ui/phonefit.js`. Not checked on a real phone.
- **FA:** اصلاح‌هایی پس از مرور هر ۱۳ بخش روی صفحهٔ باریک.
  - روی گوشی سربرگ داخل بخش‌ها یک ردیف است: ☰، اسم بخش، راهنما و ⚙. صدا و زبان در منوی اصلی‌اند.
  - کارت مسئله‌های مسابقه حدود ۲۲۰ پیکسل ارتفاع داشتند؛ دوباره یک خطی‌اند.
  - پیکسل‌های ویرایشگر اسپرایت ۲۲×۴۰ کشیده شده بودند؛ مربع شدند.
  - متن‌هایی که هنوز «تب کنسول» یا «تب پردازنده» می‌گفتند اسم بخش را می‌گویند.
  - تست: `tests/ui/phonefit.js`. روی گوشی واقعی بررسی نشده.

### v2.80.0 — Less to scroll past / اسکرولِ کمتر
- **EN:** the menu is in view as soon as the game opens, and a lab starts with its work area.
  - The first screen keeps one line and the start button. The "open everything" block is gone; the switch is in ⚙.
  - Each lab's long introduction is folded to **ⓘ About this lab**.
  - Tests: `tests/ui/knowit.js`. Not checked on a real phone.
- **FA:** منو از همان اول دیده می‌شود و هر آزمایشگاه با محیط کار شروع می‌شود.
  - صفحهٔ اول فقط یک خط و دکمهٔ شروع دارد. بخش «بلدم، همه‌چیز را باز کن» برداشته شد و کلید آن در ⚙ است.
  - توضیح بلند هر آزمایشگاه در **ⓘ این بخش چیست؟** جمع شده است.
  - تست: `tests/ui/knowit.js`. روی گوشی واقعی بررسی نشده.

### v2.79.1 — The back button does one step / دکمهٔ برگشت یک قدم
- **EN:** back now closes help, a tour or full screen first, and leaves the lab only on the next press. The Android app gets the Capacitor App plugin so the phone's back button reaches the game instead of closing it (not yet tried on a phone). Tests: `tests/ui/hub.js`.
- **FA:** «برگشت» اول راهنما، تور یا تمام‌صفحه را می‌بندد و فشار بعدی از آزمایشگاه بیرون می‌آید. برنامهٔ اندروید افزونهٔ App را گرفت تا دکمهٔ برگشت گوشی به بازی برسد و برنامه را نبندد (هنوز روی گوشی امتحان نشده).

### v2.79.0 — A main menu / منوی اصلی
- **EN:** a game-style main menu replaces the world bar and the sub-tabs.
  - One screen of 13 lab tiles with the stars earned in each; the roadmap is folded under it.
  - Inside a lab: **☰ Menu** and the lab name. The back button of the phone or browser returns too.
  - Long drop-down lists no longer push a phone page sideways.
  - Tests: `tests/ui/hub.js`, `tests/ui/header.js`. Not checked on a real phone.
- **FA:** به‌جای نوار دنیاها و زبانه‌های تو‌در‌تو، یک منوی اصلی مثل بازی‌ها.
  - یک صفحه با ۱۳ کاشی آزمایشگاه و ستاره‌های هرکدام؛ نقشهٔ راه زیر آن جمع شده است.
  - داخل هر آزمایشگاه: **☰ منو** و اسم آن. دکمهٔ «برگشت» گوشی یا مرورگر هم به منو برمی‌گردد.
  - فهرست‌های کشویی بلند دیگر صفحهٔ گوشی را پهن‌تر از عرضش نمی‌کنند.
  - تست: `tests/ui/hub.js` و `tests/ui/header.js`. روی گوشی واقعی بررسی نشده.

### v2.78.0 — Hardware you can see / سخت‌افزارِ دیدنی
- **EN:** five labs now show the machine, not only text. The game logic did not change.
  - **PLC:** inputs are panel push buttons; outputs are a spinning motor, lamps in their own colour, an alarm beacon, a gate arm, a press, a valve.
  - **AVR / ARM:** the chip on a little board, input switches and eight LEDs that show the last value written to the output port.
  - **My Computer:** a motherboard that changes with the parts you pick (memory, display, speaker, power) with a pass/fail light.
  - **My Console:** the screen sits in a handheld with a direction pad and a fire button.
  - **Cluster:** a value waiting to be read shows on the edge between two cores; waiting cores are outlined.
  - Tests: `tests/art.test.js`, `tests/ui/hardwareart.js`. Not checked on a real phone.
- **FA:** پنج بخش حالا خود دستگاه را نشان می‌دهند، نه فقط متن. منطق بازی عوض نشده.
  - **PLC:** ورودی‌ها دکمهٔ فشاری تابلو هستند؛ خروجی‌ها موتور چرخان، لامپ با رنگ خودش، چراغ آژیر، راه‌بند، پرس و شیر.
  - **AVR / ARM:** تراشه روی یک برد کوچک، با کلیدهای ورودی و هشت LED که آخرین مقدار پورت خروجی را نشان می‌دهند.
  - **کامپیوتر من:** مادربردی که با انتخاب قطعه‌ها (حافظه، نمایشگر، بلندگو، تغذیه) عوض می‌شود و چراغ قبول/رد دارد.
  - **کنسول من:** صفحه داخل یک دستگاه بازی دستی با دکمه‌های جهت و آتش است.
  - **خوشه:** مقداری که منتظر خوانده‌شدن است روی لبهٔ بین دو هسته دیده می‌شود و هستهٔ منتظر کادر رنگی دارد.
  - تست: `tests/art.test.js` و `tests/ui/hardwareart.js`. روی گوشی واقعی بررسی نشده.

### v2.77.0 — Real gate symbols / نماد درست گیت‌ها
- **EN:** gates are no longer identical boxes with a name. NOT, AND, OR, NAND, NOR, XOR and XNOR are drawn with their standard (ANSI) symbols, with the inversion bubble, on the board, on the palette buttons and printed on the breadboard chips. The name stays under each symbol. 1 and 0 are a supply and a ground sign, the clock shows a square wave. Pins did not move, so saved circuits are unchanged. Test: `tests/ui/symbols.js`.
- **FA:** گیت‌ها دیگر مستطیل‌های هم‌شکل با اسم نیستند. NOT، AND، OR، NAND، NOR، XOR و XNOR با نماد استاندارد (ANSI) و دایرهٔ وارونگی کشیده می‌شوند: روی بوم، روی دکمه‌های قطعات و روی تراشه‌های بردبورد. اسم زیر هر نماد می‌ماند. ۱ و ۰ نماد تغذیه و زمین دارند و ساعت موج مربعی. جای پایه‌ها عوض نشده و مدارهای ذخیره‌شده تغییری نمی‌کنند. تست: `tests/ui/symbols.js`.

### v2.76.0 — Light theme and breadboard view / تم روشن و نمای بردبورد
- **EN:** two new looks. Both are off until you turn them on, and both are saved.
  - **Light theme** (cream): ⚙ in the header → "Light theme". The default stays dark. Game screens (robot track, waveforms) stay dark in both.
  - **Breadboard view** (logic lab): the 🔌 button under the board draws the same circuit as real parts: toggle switches, chips, LEDs and coloured jumper wires that glow when they carry 1. Places and pins do not move, so wiring works the same. With colour-blind mode on, wires keep the colour-blind styles.
  - It is a flat drawing, not 3D. Tests: `tests/ui/themebread.js`, `tests/lighttheme.test.js`. Not checked on a real phone.
- **FA:** دو ظاهر تازه. هر دو تا روشنشان نکنی خاموش‌اند و انتخابت ذخیره می‌شود.
  - **تم روشن** (کرمی): ⚙ در سربرگ ← «تم روشن». پیش‌فرض همان تیره است. صفحه‌های بازی (پیست ربات، شکل‌موج‌ها) در هر دو تیره می‌مانند.
  - **نمای بردبورد** (آزمایشگاه منطق): دکمهٔ 🔌 زیر بوم همان مدار را به شکل قطعهٔ واقعی می‌کشد: کلید، تراشه، LED و سیم‌های رنگی که وقتی ۱ دارند می‌درخشند. جای قطعه‌ها و پایه‌ها عوض نمی‌شود و سیم‌کشی مثل قبل است. در حالت کوررنگی، سیم‌ها همان سبک کوررنگی را نگه می‌دارند.
  - طرح دوبعدی است، نه سه‌بعدی. تست: `tests/ui/themebread.js` و `tests/lighttheme.test.js`. روی گوشی واقعی بررسی نشده.

### v2.75.0 — Solutions in the other labs; help text wraps everywhere / حل مرحله در بقیهٔ آزمایشگاه‌ها و شکستن خط در راهنما
- **EN:** the same three points, checked across the other labs on a phone-sized screen.
  - **Help wraps.** Code samples and references in the ❓ help window (assembly, AVR, ARM, C, Python, VM8, Mini) were one long line that scrolled sideways on a phone. They now wrap, and the wide VM8 instruction table wraps too. All 15 topics were measured in both languages.
  - **Show a solution** (asks first) is now in the AVR/ARM lab (assembly), PLC (ladder and ST), the core cluster and the robot lab (assembly). C and Python already had examples; logic, CPU missions and the security lab already had their own. The contest and the daily problem have none on purpose. In these labs a loaded solution does earn stars (unlike the logic board, where it counts as one).
  - **PLC:** Judge now sits right under the editor, above the syntax note.
  - Tests: `tests/ui/solveother.js`. Not checked on a real phone.
- **FA:** همان سه مورد در بقیهٔ آزمایشگاه‌ها روی صفحهٔ اندازهٔ گوشی بررسی شد.
  - **متن راهنما می‌شکند.** نمونه‌کدها و مرجع‌ها در پنجرهٔ ❓ راهنما (اسمبلی، AVR، ARM، C، پایتون، VM8، Mini) روی گوشی یک خط دراز بودند که به پهلو اسکرول می‌شد. حالا می‌شکنند و جدول پهن دستورهای VM8 هم. هر ۱۵ موضوع در هر دو زبان اندازه‌گیری شد.
  - **نمایش حل مرحله** (اول می‌پرسد) حالا در آزمایشگاه AVR/ARM (اسمبلی)، PLC (نردبان و ST)، خوشهٔ هسته‌ها و ربات (اسمبلی) هست. C و پایتون از قبل نمونه داشتند؛ منطق، مأموریت‌های CPU و آزمایشگاه امنیت هم راه خودشان را دارند. مسابقه و مسئلهٔ روزانه عمداً حل ندارند. در این آزمایشگاه‌ها حلِ بارگذاری‌شده ستاره می‌دهد (برخلاف بوم منطق که یک ستاره حساب می‌شود).
  - **PLC:** دکمهٔ داوری حالا درست زیر ویرایشگر است، بالای توضیح نحو.
  - تست: `tests/ui/solveother.js`. روی گوشی واقعی بررسی نشده.

### v2.74.0 — See the solution on the board; hints wrap; Check under the board / حل مرحله روی بوم، شکستن خط راهنما، دکمهٔ بررسی زیر بوم
- **EN:** three fixes for the logic lab on phones.
  - **Hints wrap.** Opening a hint on a phone no longer stretches the page sideways; the text breaks into lines and the hint takes the full width of the card.
  - **Build the solution on the board.** After the second hint step (which asks first) there is a **Build the solution on the board** button. It places a working circuit, with its blocks, that you can switch and trace with the 0/1 values. It asks before replacing your circuit and Undo brings yours back. A board built this way counts as **one star** and sets no record; press Clear and build it yourself for the second star. The blocks it needs appear under your blocks. The circuits are the same ones the tests check (`src/reflogic.js`).
  - **Check is right under the board**, full width on phones (the one in the side panel is gone). After a check on a phone the page shows the result table.
  - Tests: `tests/reflogic.test.js` (every logic mission has a solution, it passes, stays on the board) and `tests/ui/solveboard.js` (phone, Persian and English).
  - Not checked on a real phone.
- **FA:** سه اصلاح برای آزمایشگاه منطق روی گوشی.
  - **متن راهنما خط‌به‌خط می‌شکند.** باز کردن راهنما دیگر صفحه را به پهلو نمی‌کشد و راهنما تمام عرض کارت را می‌گیرد.
  - **حل مرحله روی بوم.** بعد از مرحلهٔ دوم راهنما (که اول می‌پرسد) دکمهٔ **حل مرحله را روی بوم بچین** هست. یک مدار درست، همراه بلوک‌هایش، چیده می‌شود تا کلیدها را بزنی و با عددهای ۰/۱ دنبالش کنی. قبل از جایگزین کردن مدار تو می‌پرسد و «واگرد» مدار خودت را برمی‌گرداند. مداری که این‌طور ساخته شود **یک ستاره** حساب می‌شود و رکورد ثبت نمی‌کند؛ برای ستارهٔ دوم «پاک‌کردن» را بزن و خودت بساز. بلوک‌های لازم زیر «بلوک‌های تو» می‌آیند. این مدارها همان‌هایی‌اند که تست‌ها بررسی می‌کنند.
  - **دکمهٔ بررسی درست زیر بوم است** و روی گوشی تمام‌عرض (دکمهٔ کنار صفحه برداشته شد). بعد از بررسی روی گوشی، صفحه به جدول نتیجه می‌رود.
  - تست: `tests/reflogic.test.js` و `tests/ui/solveboard.js`. روی گوشی واقعی بررسی نشده.

### v2.73.0 — Values on the wires, and a full screen that fits sideways / مقدار روی سیم‌ها و تمام‌صفحهٔ سازگار با حالت افقی
- **EN:** two changes to the logic board, both for following a circuit on a phone.
  - **0/1 values on the wires.** Every wire now shows a small badge with the 0 or 1 it carries (green when it is 1), so you can trace a signal from a switch through the gates by eye. A gate output that nothing is wired to yet shows its value next to the dot. The **0/1 Values** button next to the zoom buttons turns it off; the choice is saved. Badges keep a readable size at any zoom and never block a tap.
  - **Full screen fits the screen.** Until you zoom by hand, the parts you have placed are fitted into the board box (width and height). With the phone sideways the parts palette moves into a column on the left, the goal shrinks to one line and the buttons become one scrolling row, so the board gets about 250 px of height instead of 160. Rotating while in full screen refits it. On a phone held upright, full screen shows a one-time tip to turn it sideways, and the page asks the browser to lock landscape while in full screen (this works in some browsers and installed apps; if it is refused nothing breaks).
  - The rest of the app stays upright: lists and text read better that way. Only the wiring board gains from landscape.
  - Tests: `tests/ui/wirevals.js` (badge count and values on a sample circuit, they follow a switch tap, off/on and saved, readable size, taps go through, full screen in portrait and at 844x390 keeps every part in view and gives the board at least 200 px).
  - Not checked: a real phone, and whether the landscape lock is honoured inside the Android app (the tip works without it).
- **FA:** دو تغییر در بوم منطق برای دنبال‌کردن مدار روی گوشی.
  - **مقدار ۰/۱ روی سیم‌ها.** هر سیم حالا یک نشان کوچک با عدد ۰ یا ۱ همان لحظه دارد (سبز وقتی ۱ است)، پس می‌توانی سیگنال را از کلید تا گیت‌ها با چشم دنبال کنی. خروجی گیتی که هنوز سیمی به آن وصل نشده، مقدارش را کنار نقطه نشان می‌دهد. دکمهٔ **۰/۱ مقدار** کنار دکمه‌های زوم آن را خاموش می‌کند و انتخابت ذخیره می‌شود. نشان‌ها در هر زوم خوانا می‌مانند و جلوی لمس را نمی‌گیرند.
  - **تمام‌صفحه به اندازهٔ صفحه.** تا وقتی خودت زوم نکرده‌ای، قطعات گذاشته‌شده در کادر بوم (عرض و ارتفاع) جا می‌شوند. با گوشی افقی، قطعات به ستونی در چپ می‌روند، هدف یک خط می‌شود و دکمه‌ها یک ردیف اسکرولی، پس ارتفاع بوم حدود ۲۵۰ به‌جای ۱۶۰ پیکسل است. چرخاندن گوشی در تمام‌صفحه دوباره جاسازی می‌کند. وقتی گوشی عمودی است، تمام‌صفحه یک‌بار پیشنهاد می‌کند گوشی را افقی کنی و از مرورگر می‌خواهد حالت افقی را قفل کند (در بعضی مرورگرها و برنامه‌های نصب‌شده کار می‌کند؛ اگر رد شد چیزی خراب نمی‌شود).
  - بقیهٔ برنامه عمودی می‌ماند: فهرست‌ها و متن‌ها عمودی بهتر خوانده می‌شوند. فقط بوم سیم‌کشی از حالت افقی سود می‌برد.
  - تست: `tests/ui/wirevals.js` (تعداد و مقدار نشان‌ها روی مدار نمونه، دنبال‌کردن لمس کلید، خاموش/روشن و ذخیره، اندازهٔ خوانا، عبور لمس، و تمام‌صفحه در حالت عمودی و ۸۴۴×۳۹۰ که همهٔ قطعات را در دید نگه می‌دارد و حداقل ۲۰۰ پیکسل ارتفاع به بوم می‌دهد).
  - بررسی نشده: گوشی واقعی، و اینکه قفل حالت افقی داخل برنامهٔ اندروید پذیرفته شود (پیشنهاد بدون آن هم کار می‌کند).

### v2.72.1 — The Android app now has a real version / برنامهٔ اندروید حالا نسخهٔ واقعی دارد
- **EN:** fixed why an installed Android app never updated.
  - Every APK built so far carried Android's default `versionCode 1` / `versionName "1.0"`, because the build never set them. Android only installs an update over an app when the new versionCode is higher, so a newer APK could look like "the same app".
  - The build now sets `versionName` to the package version and `versionCode` = major*10000 + minor*100 + patch (2.72.1 = 27201), so each release is newer than the last. `tools/android-version.js` does it; the workflow runs it before Gradle.
  - Tests: `tests/androidversion.test.js` (the formula and its ordering, refusal of bad versions, and the edit of a sample build.gradle).
  - Not fixed here, and not verified: touch gestures (pinch, full screen) inside the Android app. They pass in a phone-sized browser with simulated touches; no real Android phone has been tried. Updating from an APK built with a different signing key still needs a one-time uninstall (that loses the saved progress), so export your progress first.
- **FA:** دلیل اینکه برنامهٔ نصب‌شدهٔ اندروید هیچ‌وقت به‌روز نمی‌شد پیدا و رفع شد.
  - همهٔ APKهای ساخته‌شده تا امروز `versionCode 1` و `versionName "1.0"` پیش‌فرض را داشتند، چون ساخت هرگز آن‌ها را تنظیم نمی‌کرد. اندروید فقط وقتی نسخه را روی برنامهٔ نصب‌شده می‌نشاند که versionCode تازه بزرگ‌تر باشد، پس APK جدیدتر «همان برنامه» به نظر می‌رسید.
  - حالا `versionName` برابر نسخهٔ بسته است و `versionCode` = major*10000 + minor*100 + patch (نسخهٔ ۲٫۷۲٫۱ می‌شود ۲۷۲۰۱). `tools/android-version.js` این کار را می‌کند و workflow پیش از Gradle اجرایش می‌کند.
  - تست: `tests/androidversion.test.js` (فرمول و ترتیب، رد نسخهٔ نامعتبر، و ویرایش یک build.gradle نمونه).
  - اینجا رفع نشد و بررسی هم نشده: ژست‌های لمسی (پینچ، تمام‌صفحه) داخل برنامهٔ اندروید. در مرورگر هم‌اندازهٔ گوشی با لمس شبیه‌سازی‌شده پاس می‌شوند؛ روی گوشی واقعی امتحان نشده. به‌روزرسانی روی APKای که با کلید امضای دیگری ساخته شده هنوز یک بار حذف و نصب دوباره می‌خواهد (پیشرفت ذخیره‌شده از دست می‌رود)، پس اول پیشرفتت را خروجی بگیر.

### v2.72.0 — A larger logic board on phones / بوم منطق بزرگ‌تر روی گوشی
- **EN:** on a phone, a new mission board now puts the lamps closer to the switches (x 560 instead of 800) and starts zoomed in as far as the width allows (1.4x for all 35 logic missions), so gates and pins are about 40% larger and the whole circuit is still in view. Pinch and the 🔍 buttons still work, and once you zoom by hand your choice is kept.
  - Unchanged: desktop and tablet layouts; circuits you already saved; shared circuit codes (they load on the wide board, then the zoom adjusts). If you press Clear on a phone you get the narrow board again.
  - Checked on all 35 logic missions at 360 px: every switch and lamp is inside the visible box at first. Not checked on a real phone.
  - Tests: `tests/boardnarrow.test.js` (the narrow board moves only the lamps; the checker does not care) and updated `mobile_touch` / `benchfull` UI tests (they now check that every part is in view instead of "no sideways scroll").
  - Known: the board is still 520 units tall, so on a phone there is empty space under a small circuit; Full screen (⛶) uses it.
- **FA:** روی گوشی، بوم مأموریت تازه حالا لامپ‌ها را نزدیک‌تر به کلیدها می‌چیند (x ۵۶۰ به‌جای ۸۰۰) و با بیشترین زومی که عرض اجازه می‌دهد شروع می‌شود (۱٫۴ برابر برای هر ۳۵ مأموریت منطق)، پس گیت‌ها و پایه‌ها حدود ۴۰٪ بزرگ‌ترند و کل مدار هنوز در دید است. پینچ و دکمه‌های 🔍 کار می‌کنند و بعد از زوم دستی انتخابت یادآوری می‌شود.
  - بدون تغییر: چینش دسکتاپ و تبلت، مدارهای ذخیره‌شدهٔ قبلی، و کدهای مدار اشتراکی (روی بوم پهن باز می‌شوند و بعد زوم تنظیم می‌شود). اگر روی گوشی «پاک‌کردن» بزنی دوباره بوم باریک می‌گیری.
  - روی هر ۳۵ مأموریت منطق در ۳۶۰ پیکسل سنجیده شد: همهٔ کلیدها و لامپ‌ها در ابتدا داخل کادر دیدند. روی گوشی واقعی سنجیده نشده.
  - تست‌ها: `tests/boardnarrow.test.js` و به‌روزرسانی تست‌های `mobile_touch` و `benchfull`.
  - شناخته‌شده: ارتفاع بوم هنوز ۵۲۰ واحد است، پس زیر مدار کوچک فضای خالی می‌ماند؛ تمام‌صفحه (⛶) از آن استفاده می‌کند.

### v2.71.0 — Sumo in the robot lab / سومو در آزمایشگاه ربات
- **EN:** a new optional robot mission, **R13 Sumo: push it out**.
  - The ring has a black edge band that the line sensors see. A block stands somewhere inside; the front distance sensor finds it, and you push it over the edge. The run ends the moment the block's centre is on the band. Driving out of the ring yourself ends the run too (status "fell").
  - The block moves with the robot (no spin, no friction) and touching it is not a crash. If the robot only turns into it, it is nudged away.
  - The hidden test starts the block on the other side, so a fixed turn passes the visible test and fails the hidden one. The reference program (Arduino C and MicroPython, both chips) backs off from the edge, pushes when the front sensor sees something, and spins left otherwise.
  - Why the block only has to reach the band: the line sensors sit 50 mm ahead of the robot's centre, the block's centre is 107 mm ahead of it when pushed, so a block that had to leave the ring completely would be out of reach before the sensors saw the edge.
  - Also fixed: the lesson lamp ("Y = 1") no longer has the 22 px dot drawn over its label; the robot page intro mentions the distance sensor.
  - Tests: 5 new tests in `tests/robotdist.test.js` (references on both chips and languages, edge and block sensing, pushing, fall-out / fixed-turn / endless spin, snapshot and restore) and a sumo section in `tests/ui/robotdist.js`.
- **FA:** یک مأموریت اختیاری تازهٔ ربات: **R13 سومو: بلوک را بیرون بران**.
  - رینگ یک نوار سیاه لبه دارد که حسگرهای خط می‌بینند. یک بلوک جایی داخل رینگ است؛ حسگر فاصلهٔ جلو پیدایش می‌کند و تو از لبه ردش می‌کنی. اجرا همان لحظه که مرکز بلوک روی نوار برسد تمام می‌شود. اگر خودت از رینگ بیرون بروی هم اجرا تمام می‌شود (وضعیت «افتاد»).
  - بلوک همراه ربات حرکت می‌کند (بدون چرخش و اصطکاک) و برخورد با آن تصادف نیست. اگر ربات فقط به سمتش بچرخد، بلوک کمی دور می‌شود.
  - در تست پنهان بلوک از طرف دیگر شروع می‌شود، پس چرخش ثابت تست دیده‌شده را رد می‌شود و پنهان را می‌بازد. برنامهٔ مرجع (C آردوینو و MicroPython، هر دو تراشه) از لبه عقب می‌رود، وقتی حسگر جلو چیزی ببیند هل می‌دهد و در غیر این صورت به چپ می‌چرخد.
  - چرا بلوک فقط باید به نوار برسد: حسگرهای خط ۵۰ میلی‌متر جلوتر از مرکز ربات‌اند و مرکز بلوک هنگام هل‌دادن ۱۰۷ میلی‌متر جلوتر است؛ اگر بلوک باید کامل از رینگ بیرون می‌رفت، پیش از دیدن لبه توسط حسگرها از دسترس خارج می‌شد.
  - همچنین: لامپ درس («Y = 1») دیگر نقطهٔ ۲۲ پیکسلی روی برچسبش ندارد؛ مقدمهٔ صفحهٔ ربات حسگر فاصله را ذکر می‌کند.
  - تست‌ها: ۵ تست تازه در `tests/robotdist.test.js` و بخش سومو در `tests/ui/robotdist.js`.

### v2.70.1 — Phone layout fixes from a first-time-player review / اصلاح چینش گوشی پس از بررسی تازه‌کار
- **EN:** found by walking every lab on a 390 px phone as a new player.
  - The "Already know this stuff?" line on the first screen was squeezed into a one-word-per-line column next to its button; it now wraps above it.
  - Mission names in the strip are no longer cut after about 11 characters ("T0 · Tutorial: your firs…"); the strip scrolls sideways anyway.
  - The four header buttons are at least 44 px (they were 38 x 40), and the language button shows a 🌐 so it reads as a language switch.
  - Test: `tests/ui/phonelayout.js` (English and Persian).
  - Known and not changed: on a phone the board of the logic lab starts about two thirds of the way down the page, below the mission text; the robot lab opens with a long paragraph and Assembly as the language.
- **FA:** نتیجهٔ گشتن در همهٔ آزمایشگاه‌ها روی گوشی ۳۹۰ پیکسلی به‌عنوان بازیکن تازه.
  - جملهٔ «از قبل بلدی؟» در صفحهٔ اول کنار دکمه‌اش به ستونی یک‌کلمه‌ای فشرده شده بود؛ حالا بالای دکمه می‌شکند.
  - اسم مأموریت‌ها در نوار دیگر بعد از حدود ۱۱ حرف بریده نمی‌شود (نوار خودش افقی اسکرول می‌شود).
  - چهار دکمهٔ هدر دست‌کم ۴۴ پیکسل شدند (۳۸×۴۰ بودند) و دکمهٔ زبان 🌐 دارد.
  - تست: `tests/ui/phonelayout.js` (انگلیسی و فارسی).
  - شناخته‌شده و تغییرنکرده: روی گوشی بوم آزمایشگاه منطق از حدود دوسوم پایین صفحه، زیر متن مأموریت، شروع می‌شود؛ آزمایشگاه ربات با یک پاراگراف بلند و زبان اسمبلی باز می‌شود.

### v2.70.0 — Pinch to zoom and a full-screen workbench / زوم با دو انگشت و میز کار تمام‌صفحه
- **EN:** two touch features for wiring circuits on a phone.
  - **Pinch to zoom** on the logic board: put two fingers on it and spread or pinch; the point between your fingers stays where it is, and the zoom is remembered. A wiring or drag gesture that your first finger had started is cancelled when the second finger lands, so a pinch never moves a part or draws a wire by accident. Zoom range is now 1x to 3x (the 🔍 buttons use the same range).
  - **⛶ Full screen** (button next to the zoom buttons): the parts, the board and the buttons fill the whole screen, with the mission goal on top and a **Check** button that leaves full screen and shows the result. **Exit** (or Esc) goes back. Tip: turn the phone sideways for a bigger board.
  - Test: `tests/ui/benchfull.js` (pinch out and in, zoom remembered, panning after zoom, full screen covers the screen, goal / Check / palette / Undo are there, adding a part works, Esc / button / Check leave it).
  - Not tested: real fingers on a real phone. The test sends two-finger touch events to a phone-sized browser.
- **FA:** دو قابلیت لمسی برای سیم‌کشی مدار روی گوشی.
  - **زوم با دو انگشت** روی بوم منطق: دو انگشت را روی بوم بگذار و باز یا بسته کن؛ نقطهٔ میان انگشت‌ها سر جایش می‌ماند و زوم یادآوری می‌شود. اگر انگشت اول کشیدن قطعه یا سیم را شروع کرده بود، با نشستن انگشت دوم آن لغو می‌شود، پس زوم هیچ‌وقت اتفاقی قطعه‌ای را جابه‌جا یا سیمی نمی‌کشد. بازهٔ زوم حالا ۱ تا ۳ برابر است.
  - **⛶ تمام‌صفحه** (کنار دکمه‌های زوم): قطعات، بوم و دکمه‌ها کل صفحه را می‌گیرند؛ هدف مأموریت بالای صفحه است و دکمهٔ **بررسی** از تمام‌صفحه بیرون می‌آید و نتیجه را نشان می‌دهد. **خروج** (یا Esc) برمی‌گرداند. نکته: گوشی را افقی بگیر تا بوم بزرگ‌تر شود.
  - تست: `tests/ui/benchfull.js`. تست‌نشده: انگشت واقعی روی گوشی واقعی؛ تست فقط رویداد لمس دو‌انگشتی را به مرورگری با اندازهٔ گوشی می‌فرستد.

### v2.69.1 — The whole logic board fits on a phone / کل بوم منطق روی گوشی جا می‌شود
- **EN:** on phones the logic board used to start zoomed in 1.5x, so the output lamp (and wires going to it) sat off the right edge of the screen. It now starts with the whole board in view. Zoom in with 🔍+ when you want bigger parts; that choice is remembered, and while zoomed you can still drag empty space to pan. Parts are smaller at the default zoom: that is the price of seeing the whole circuit at once on a narrow screen.
  - Test: `tests/ui/mobile_touch.js` now checks that a phone starts with no sideways scrolling, then zooms in on purpose and checks that panning works.
- **FA:** روی گوشی بوم منطق از ابتدا ۱٫۵ برابر بزرگ بود و لامپ خروجی (و سیم‌هایش) بیرون از لبهٔ راست صفحه می‌افتاد. حالا با دیدن کل بوم شروع می‌شود. هر وقت قطعات بزرگ‌تر خواستی با 🔍+ زوم کن؛ این انتخاب یادآوری می‌شود و در حالت زوم هم می‌توانی فضای خالی را بکشی و بوم را جابه‌جا کنی. قطعات در زوم پیش‌فرض کوچک‌ترند: بهای دیدن کل مدار روی صفحهٔ باریک.

### v2.69.0 — Obstacles, a maze and a strip chart in the robot lab / مانع، ماز و نمودار در آزمایشگاه ربات
- **EN:** the robot now has a **distance sensor** and three new optional missions that use it (all three earn stars the usual way; the third star needs the hidden mirrored variant too).
  - **R10 Stop before the wall**, **R11 The box on the line** (the box is taken away once you have waited near it, then the line continues), **R12 The maze** (no line: follow the left wall to the exit).
  - Read it as `analogRead(DISTANCE_FRONT / DISTANCE_LEFT / DISTANCE_RIGHT)` in C, `ADC(Pin(DISTANCE_FRONT)).read()` in MicroPython, or in registers: write `64 + n` to the output port (0 front, 1 left, 2 right), then read input bits 3..7 = centimetres (31 = nothing within 31 cm). Old tracks do not show these bits, so old programs behave exactly as before.
  - Driving into a wall or box now ends the run with a **crash** status.
  - **See what the robot sees:** the three distance rays are drawn on the track, a **strip chart** under the track plots the sensors, wheel speeds and front distance for the last 400 steps, and a **speed slider** sets how fast Play runs.
  - Tests: `tests/robotdist.test.js` (10 tests: the port protocol on both chips and all three languages, crash, R10 / R11 / R12 pass and fail cases, snapshot and restore) and `tests/ui/robotdist.js` (chart, slider, read-out, painted walls, phone width). The sumo arena is not built yet.
- **FA:** ربات حالا **حسگر فاصله** دارد و سه مأموریت اختیاری تازه که از آن استفاده می‌کنند (ستاره‌ها مثل همیشه؛ ستارهٔ سوم به نسخهٔ پنهان آینه‌شده هم نیاز دارد).
  - **R10 پیش از دیوار بایست**، **R11 جعبه روی خط** (جعبه بعد از اینکه نزدیکش صبر کردی برداشته می‌شود و خط ادامه دارد)، **R12 ماز** (بدون خط: دیوار چپ را دنبال کن تا خروج).
  - خواندن: در C با `analogRead(DISTANCE_FRONT / DISTANCE_LEFT / DISTANCE_RIGHT)`، در MicroPython با `ADC(Pin(DISTANCE_FRONT)).read()`، یا با ثبات‌ها: `64 + n` را روی پورت خروجی بنویس (۰ جلو، ۱ چپ، ۲ راست) و بیت‌های ۳ تا ۷ ورودی را بخوان = سانتی‌متر (۳۱ یعنی چیزی در ۳۱ سانتی‌متر نیست). مسیرهای قدیمی این بیت‌ها را نشان نمی‌دهند، پس برنامه‌های قدیمی دقیقاً مثل قبل کار می‌کنند.
  - برخورد با دیوار یا جعبه حالا اجرا را با وضعیت **تصادف** تمام می‌کند.
  - **ببین ربات چه می‌بیند:** سه پرتو فاصله روی مسیر کشیده می‌شود، یک **نمودار نواری** زیر مسیر سنسورها، سرعت چرخ‌ها و فاصلهٔ جلو را برای ۴۰۰ گام آخر نشان می‌دهد و یک **اسلایدر سرعت** تندی «پخش» را تعیین می‌کند.
  - تست‌ها: `tests/robotdist.test.js` و `tests/ui/robotdist.js`. میدان سومو هنوز ساخته نشده.

### v2.68.0 — Arduino C and MicroPython for the robot / C آردوینو و MicroPython برای ربات
- **EN:** the robot lab now speaks the dialects people meet on real boards. **C:** `setup()` + `loop()`, `pinMode`, `digitalRead`, `digitalWrite`, `analogWrite`, `delay`, and named pins (`SENSOR_LEFT/CENTER/RIGHT`, `MOTOR_LEFT/RIGHT` and the two reverse pins). **Python:** `from machine import Pin, PWM`, `Pin(n, Pin.IN/OUT)` with `.value()` / `.on()` / `.off()`, `PWM(Pin(n)).duty(0..255)`, `time.sleep_ms(n)`. The "Example program" button now gives this style for every track (and a second button keeps the register-style example, `PINB` / `PORTB` and `read()` / `write()`, which still works). All 14 tracks have examples in both languages and earn 3 stars on both chips.
  - How it works (`src/robotapi.js`): a short prelude written in the same C / Python subset is put in front of the program and the result goes through the normal compiler, so **Compile** shows exactly what the chip runs; MicroPython objects are pin numbers underneath (a line-by-line rewrite, so error lines are still yours). Programs that do not use these names are not touched.
  - **New: a simulated PWM unit.** `analogWrite` / `.duty()` set a wheel's duty like a real board's timer would, whatever the program is doing: a write to the output port with bit 7 set is a duty command (bit 6 = wheel, bits 0..5 = duty), after which that wheel runs at its duty while its motor bit is on. The software PWM of R6 / R7 (switching a motor bit fast yourself) still works and is still how the assembly track is done. A first version used software PWM inside `analogWrite`; it was dropped because its waveform depended on how often the program called functions, not on time.
  - Honest differences from the real boards: pin n is bit n of the input port (sensors) and of the output port (motors), like `PINB` / `PORTB`; values are 8-bit; `delay(ms)` takes 0..255 and is calibrated to the simulated 100 kHz clock (100 cycles per ms, tested within 5 %); only pins 0 and 1 have PWM; no floats, strings or classes in Python; no `time.sleep`, `duty_u16`, interrupts or timers.
  - Tests: `tests/robotapi.test.js` (11 tests: pass-through of old programs, every track x chip x language with the new examples, delay calibration, pins, the PWM unit, `setup()` / `loop()`, user-defined names win, error lines, MicroPython idioms and their errors).
- **FA:** شبیه‌ساز ربات حالا لهجه‌ای را می‌فهمد که روی بردهای واقعی می‌بینی. **C:** `setup()` و `loop()`، `pinMode`، `digitalRead`، `digitalWrite`، `analogWrite`، `delay` و پایه‌های نام‌دار. **پایتون:** `from machine import Pin, PWM`، `Pin(n, Pin.IN/OUT)` با `.value()` و `.on()` و `.off()`، `PWM(Pin(n)).duty(0..255)` و `time.sleep_ms(n)`. دکمهٔ «برنامهٔ نمونه» حالا همین سبک را برای هر مسیر می‌دهد و دکمهٔ دومی نمونهٔ سبک ثبات‌ها (`PINB` / `PORTB`) را نگه می‌دارد؛ آن سبک هنوز کار می‌کند. هر ۱۴ مسیر در هر دو زبان نمونه دارند و روی هر دو تراشه ۳ ستاره می‌گیرند.
  - **تازه:** یک واحد PWM شبیه‌سازی‌شده. `analogWrite` و `.duty()` سرعت چرخ را مثل تایمر یک برد واقعی تعیین می‌کنند، بدون اینکه برنامه مشغول چیزی باشد. PWM نرم‌افزاری R6 و R7 (قطع و وصل سریع بیت موتور) هنوز کار می‌کند.
  - تفاوت‌ها با بردهای واقعی: پایهٔ n همان بیت n از پورت ورودی (سنسورها) و خروجی (موتورها) است؛ مقدارها ۸ بیتی‌اند؛ `delay(ms)` بین ۰ تا ۲۵۵ و با ساعت ۱۰۰ کیلوهرتزی شبیه‌ساز هماهنگ است؛ فقط پایه‌های ۰ و ۱ PWM دارند؛ در پایتون اعشار و رشته و کلاس نداریم؛ `time.sleep` و `duty_u16` و وقفه و تایمر وجود ندارند.

