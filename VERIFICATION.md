# What is verified, and against what / چه چیزی و در برابر چه چیزی سنجیده شده

CPU Forge is a teaching tool, so it matters which claims were checked against an **independent** reference and which only against our own code.
This page says so plainly (the idea is borrowed from `DATASHEET_VERIFICATION.md` in the sister project VoltaLab).

## Checked against a real tool (independent)
| Claim | Reference | How | Where |
|---|---|---|---|
| The C subset's operator semantics (8-bit wrap at every operator, `<<`/`>>`, `/`, `%`, comparisons, `&&`/`||` as 0/1, `?:`, functions, arrays, loops, `break`/`continue`) | **gcc** (real C, every operator result cast to `uint8_t`) | the same random programs as the fuzz test, compiled and run by gcc; ≈3400 runs, 0 differences. Cases that are undefined behaviour in C (divide by zero, shift ≥ 32) are skipped. | `tests/realcheck.test.js` |
| The Python subset's semantics (floor division, `%`, shifts, chained comparisons, `and`/`or`/`not` as 0/1, `min`/`max`, tuple swaps, every `range` form, `while`, `elif`) | **CPython 3** (every result `& 255`) | same method; ≈3300 runs, 0 differences. Division by zero skipped. | `tests/realcheck.test.js` |
| The harness can fail | deliberate bugs put into the oracles | a wrong shift, a wrong `%` → mismatches reported | (manual check, see CHANGELOG) |

These tests need `gcc` and `python3`; they are skipped when those are missing (CI has both).

## Checked only against our own reference (not independent)
- **AVR and ARM instruction semantics, flags and cycle counts** (`src/avr.js`, `src/arm.js`): compiled and hand-written programs agree with JS oracles written from the instruction-set manuals. No comparison with `avr-gcc`, `simavr`, QEMU or real hardware has been made.
- **Cycle counts used for the stars (par values):** measured on our own simulator with our own reference programs; not tuned with real players.
- **Compiler output speed/size** (the C/Python vs assembly comparison): reference programs written by us.

## Not verified
- Real devices; Safari, Firefox and phones; screen readers.
- Persian text has not been reviewed by a native editor.
- Difficulty and star thresholds have not been tested with real players.

## Known, documented differences from real languages
C subset: all values are 8-bit with no promotion to `int` (so `(a + b) > 250` is evaluated in 8 bits). Division by zero gives 255 (undefined in C). Python subset: no floats, strings, `import`; `and`/`or` give 0 or 1, not an operand. See the in-game help pages "C for AVR and ARM" and "Python for AVR and ARM".
