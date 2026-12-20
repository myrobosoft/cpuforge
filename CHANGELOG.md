# Changelog

Version sections are generated from README.md (`node tools/release-notes.js --changelog > CHANGELOG.md`); newest first.

## v2.62.1 — proper release pages

The GitHub release pages only said "Full Changelog". Now each release carries notes taken from the README's version section, a download table (what each file is), a licence line, the **source zip** (it was built but never attached) and an APK with the version in its name (`CPU-Forge-vX.Y.Z-debug.apk` instead of the same `app-debug.apk` every time). To fix the page of an existing tag, run the "Release (web file)" workflow by hand and give it the tag. `tools/release-notes.js` makes the notes and `CHANGELOG.md` (`node tools/release-notes.js --changelog > CHANGELOG.md`); a test fails if `CHANGELOG.md` is behind the version.

## v2.62.0 — guided tours for every lab

The guided tour used to exist only for the Logic Lab and the CPU lab. Now every lab that has a task has one: **PLC, Robot, Machines, Security challenges, Contest, Console, CHIP-8, Cluster and Computer**. The first time you open a lab a one-line banner offers "Take the tour" or "No thanks" (remembered per lab). Each tour is 5 to 8 steps that highlight the real controls: where to write code, how to compile and step, what the lamps and stars mean. The help (❓) lists a tour for every lab and switches to the right tab. A new UI test walks every tour in both languages and fails if any step cannot find its target.

## v2.61.1 — PLC on a phone: lamps and buttons together, Judge closer

On a phone the PLC inputs (buttons) and outputs (lamps) were far apart and the Judge button was a long scroll above the machine. Now the I/O block comes first in the simulator panel with its headings and items aligned on the same side, the control buttons are compact (about two rows instead of five), and the editor is shorter on phones, so Judge is about 110 px above the inputs instead of about 270 px. Desktop is unchanged.

## v2.61.0 — PLC: a first timer before the traffic light

The PLC main path jumped from a 2-line reference (P2) to an 11-line one (P3, the first timer and a state machine). New main-path mission **P2c "Delayed start"**: a beacon lights only after a button has been held for 2 s in a row, and letting go resets the count. It is the smallest possible `TON` exercise, with a hint, an independent test oracle and wrong-program checks (`Q0 = I0` and a 1.9 s timer fail). The judge's ±1-scan timer tolerance is unchanged. Nothing becomes locked for existing saves (PLC missions are not gated).

## v2.60.0 — a gentler climb (difficulty standardised)

Measured the size of every main-path mission's reference solution (parts wired by hand) and smoothed the steepest steps with four new main-path stepping stones, each with a lesson, deep dive, hint and solution:
- **L1c** AND from NAND and **L1d** OR from NAND (before XOR from NAND, which was 4x bigger than the mission before it).
- **L7d** Are the two numbers equal? (before the 2-bit comparator, which needs 10 parts).
- **B2b** 4-bit incrementer (before the counter, which was 14 parts after a 4-part mission).
Saves keep working: L2 and B3 still open as before (`Missions.AFTER`), so nothing that was open becomes locked. A test (`tests/difficulty.test.js`) now fails if a main-path logic mission is more than 3.5x bigger than the one before it. One accepted exception is listed in the test: B5 (RAM).

## v2.59.1 — mission list status at a glance

Taken from Nand Game (cleared levels green, working ones blue): in the logic and CPU mission lists a mission with every star has a green edge, a solved one a blue edge, an open one none, a locked one is dimmed. The stars stay, so the meaning never depends on colour alone.

## v2.59.0 — select, move, copy and paste several parts

Logic lab: drag a box on empty space (mouse) or Shift/Ctrl+click to select several parts; drag any selected part to move the whole group; Ctrl+C / Ctrl+V pastes a copy with the wires between the copied parts; Delete removes the group (parts that belong to a mission stay); Ctrl+A selects all; Esc clears; undo covers all of it. A mission keeps its own inputs, outputs and clock, so those are not pasted into a mission. On touch screens dragging empty space still pans the board.

## v2.58.0 — ideas from similar games

What players of Turing Complete, Nand Game, Wokwi and Falstad praise or complain about (reviews, Hacker News and Tildes threads) led to three additions:
- **Share a circuit as a link:** in the logic lab, 🔗 «Copy link» gives an address ending in `#c=…`. Whoever opens it, at start-up or by pasting it into an already open tab, lands on that circuit (no install, no account). A mission that is still locked, or a damaged link, shows a message instead.
- **Colour-blind friendly signals** (⚙): live wires and lamps are solid, thick and orange; dead ones are dotted, thin and blue, so the value never depends on colour alone.
- **«I already know this»:** a brand-new player can open every mission from the first screen; stars still count.

## v2.57.1

Phone: tighter spacing above the logic board (it now starts about 85 px higher than in v2.55). The header shows the chip mark of the app icon (inline SVG) instead of the ⚙ emoji.

## v2.57.0 — robot arena and phone layout

The robot arena canvas was squeezed into a square frame (the robot and track looked distorted). It is now drawn 16:9, full width, at 960×540. On phones the hint button is an icon beside the mission text and the logic board starts about 40 px higher.

## v2.56.0 — visual polish

Latin code inside Persian text is now isolated (`App.rich`), the empty result panel and the clipped CPU option are fixed, the logic-lab tutorial is one line with all steps one tap away, and on phones the brief is clamped so the board starts higher.

## Earlier history

Generated from the git history; newest first.

- World accent colors and short fade-in transitions
- Logic lab: board above the lesson; nicer robot rendering
- Contrast: dark text on lit LED pill
- Compact roadmap hub on phones
- Richer hints for B1-B6 (blocks, register, counter, ALU, RAM)
- Richer hints and annotated recipes for L8, L9, S1-S5
- Richer hints and annotated recipes for L5-L7
- Richer hints and annotated recipes for L3 and L4
- Docs: world map in README, CHANGELOG, version 2.24.0
- G6: daily challenge and streak
- G5: profile, titles and achievements
- Better L2 hint and annotated recipe
- G7: warm-up mission L1b (NOT from NAND)
- G4: tabs grouped into four worlds, mobile bottom bar
- G3: demo reel on the roadmap hub
- G1/G2: Continue button and honest era cards; sound, particles, star banner, mute; G-roadmap
- PLC ST: integers, analog I/O, mission P8 (level control with a valve)
- PLC: Structured Text (IEC 61131-3 subset) on the same scan machine
- Robot PWM missions R6 (speed limit) and R7 (the cup) with AVR/ARM references
- Mini on the VM8 console: language select, Mini reference interpreter
- a11y: labels for pixel/maze cells and code box
- R4.6: My Computer builder (parts, budget, scorecard)
- R4.5: Cluster tab — multi-core machine with blocking ports, missions C1-C3
- R4.4: console sound (BEEP) and timer (TIME), jingle bonus, game missions G6/G7
- R4.3: gate-level ALU (mission B6) seated in the player's 4-bit CPU
- A5: two-pass assembler problem (forward jumps)
- R4.2: write-your-own-assembler track (A1-A4); Mini mem[] arrays and ADDI
- R3.2: challenge packs (JSON export/import) with sample pack
- R2.3: test bench language and bug-hunt missions in logic sandbox
- R2.2: state machine editor and synthesis in logic sandbox
- R4.1: Mini language compiler to the player's own CPU, in the Contest tab
- R3.1: custom contest problems with share codes
- R2.1: truth table to circuit (Quine-McCluskey) in logic sandbox
- R1.3: personal records and share codes in Contest tab
- R1.2: CPU waveform viewer with VCD export
- Roadmap v2 from competitor analysis; R1.1 printable CPU datasheet
- VM8 game-writing missions with frame-by-frame judging
- My Console: VM8 bytecode console whose interpreter the player writes for their own CPU
- Fix RTL star counters in Machines, PLC and Robot tabs
- Robot tab: line-following robot driven by AVR/ARM programs, five tracks with hidden mirrored variants
- PLC closed-loop missions: simulated tank with leak and three-floor elevator
- PLC tab: ladder logic simulator with scan cycle, timers, counters and five industrial missions
- AVR and ARM engines, Machines tab with six missions and cross-architecture comparison
- Graphics lab (display chip missions), Maze Bot challenges A1-A3, docs
- CHIP-8 tab: VM, assembler, three original ROMs, frame stepping and rewind
- Arcade tab: Maze Bot on the player's own CPU, frame stepping, rewind, character and maze editor
- Deep-dive layer for all 30 lessons
- Contest tab (G2): original olympiad-style problems judged on the player's CPU, plus archive of real contests
- Challenges tab (G1): 4 attack + 2 defence CTF-style puzzles on the simulated CPU; GPU stage in roadmap
- Roadmap: competition readiness track (G1-G5)
- Era 1.5: five block-based missions (4-bit adder, register, counter, ALU, RAM 4x1)
- Block packaging: save a circuit as a reusable block (multi-output, sequential, cost-transparent)
- Tutorial mission T0 with self-ticking checklist
- CPU Forge v0.5: lessons, mobile layout, PWA, CI workflows
