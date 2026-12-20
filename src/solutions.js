/*
 * solutions.js — reference solutions, formulas and example programs.
 * Single source of truth: the in-game help SHOWS these and the tests RUN them,
 * so a solution shown to a player is always one that passed.
 *
 * CPU_NEEDS says which kind of CPU each solution was verified on:
 *   nano = Nano-4 preset, lean = Classic-8 trimmed (32 words RAM, no stack/MUL),
 *   tiny = 4 regs, 5-bit immediate, 8 words RAM (mission C9).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Solutions = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var CPU = {};
  CPU.C1 = `
  IN R0
  IN R1
  ADD R0, R1
  OUT R0
  HLT`;
  CPU.C2 = `
  IN R0
  LDI R1, 0
loop:
  INC R1
  OUT R1
  CMP R1, R0
  JNZ loop
  HLT`;
  CPU.C2b = `
  IN R0          ; N
loop:
  OUT R0         ; print the counter
  DEC R0         ; count down (sets Z when it reaches 0)
  JNZ loop       ; not zero yet: again
  HLT`;
  CPU.C2c = `
  IN R0          ; N, also the counter
  LDI R1, 0      ; running total
loop:
  ADD R1, R0     ; total += counter
  DEC R0         ; counter - 1
  JNZ loop
  OUT R1
  HLT`;
  CPU.C3 = `
  IN R0          ; a
  IN R1          ; b
  LDI R2, 0      ; sum
loop:
  CMPI R1, 0
  JZ done
  ADD R2, R0
  DEC R1
  JMP loop
done:
  OUT R2
  HLT`;
  CPU.C4 = `
  IN R0
  LDI R1, 1
  LDI R2, 1
loop:
  OUT R1
  MOV R3, R1
  ADD R3, R2
  MOV R1, R2
  MOV R2, R3
  DEC R0
  JNZ loop
  HLT`;
  CPU.C4b = `
  IN R0          ; the number
  LDI R1, 0      ; ones found
  LDI R2, 8      ; bits left to look at
loop:
  SHR R0         ; C = the bit that fell out
  JNC zero       ; it was 0: nothing to count
  INC R1         ; it was 1: count it
zero:
  DEC R2
  JNZ loop
  OUT R1
  HLT`;
  CPU.C5 = `
  LD R0, [0]     ; n
  LDI R1, 1      ; pointer
  LDI R2, 0      ; max
loop:
  LDX R3, [R1]
  CMP R2, R3
  JNC skip
  MOV R2, R3
skip:
  INC R1
  DEC R0
  JNZ loop
  OUT R2
  HLT`;
  CPU.C5b = `
  LD R0, [0]     ; n = how many numbers
  LDI R1, 1      ; pointer to a1
  LDI R2, 0      ; total
loop:
  LDX R3, [R1]   ; the next number
  ADD R2, R3
  INC R1         ; next address
  DEC R0         ; one fewer to go
  JNZ loop
  OUT R2
  HLT`;
  CPU.C6 = `
  LD R0, [0]
  DEC R0         ; passes
  JZ done
outer:
  MOV R1, R0
  LDI R2, 1
inner:
  LDX R3, [R2]
  INC R2
  LDX R4, [R2]
  CMP R4, R3     ; C = next < current
  JNC noswap
  STX [R2], R3
  DEC R2
  STX [R2], R4
  INC R2
noswap:
  DEC R1
  JNZ inner
  DEC R0
  JNZ outer
done:
  HLT`;
  CPU.C7 = `
  IN R0
  CMPI R0, 2
  JC no
  LDI R1, 2
dloop:
  CMP R1, R0
  JZ yes
  MOV R2, R0
sub:
  CMP R2, R1
  JC next
  SUB R2, R1
  JMP sub
next:
  CMPI R2, 0
  JZ no
  INC R1
  JMP dloop
yes:
  LDI R3, 1
  OUT R3
  HLT
no:
  LDI R3, 0
  OUT R3
  HLT`;
  CPU.C7b = `
  IN R0          ; a
  IN R1          ; b
loop:
  CMP R0, R1
  JZ done        ; equal: that is the gcd
  JC less        ; a < b (borrow)
  SUB R0, R1     ; a > b: a = a - b
  JMP loop
less:
  SUB R1, R0     ; b = b - a
  JMP loop
done:
  OUT R0
  HLT`;
  CPU.C8 = `
  IN R0
cycle:
  LDI R1, 1
  OUT R1
  LDI R2, 10
gloop:
  DEC R2
  JNZ gloop
  LDI R1, 2
  OUT R1
  LDI R2, 3
yloop:
  DEC R2
  JNZ yloop
  LDI R1, 4
  OUT R1
  LDI R2, 10
rloop:
  DEC R2
  JNZ rloop
  DEC R0
  JNZ cycle
  HLT`;
  CPU.C9 = `
  LD R0, [0]
  LDI R1, 1
  MOV R2, R0
loop:
  CMP R1, R2
  JNC done
  LDX R0, [R1]
  LDX R3, [R2]
  STX [R1], R3
  STX [R2], R0
  INC R1
  DEC R2
  JMP loop
done:
  HLT`;
  CPU.C10 = `
  LDI R0, 8       ; ball at x=3
  LDI R1, 0       ; 0 = right, 1 = left
  LDI R2, 20      ; frames
frame:
  OUT R0
  CMPI R1, 0
  JNZ left
  SHL R0
  CMPI R0, 128    ; arrived at x=7?
  JNZ next
  IN R3           ; paddle
  CMPI R3, 0
  JZ lose
  LDI R1, 1
  JMP next
left:
  SHR R0
  CMPI R0, 1      ; arrived at x=0?
  JNZ next
  LDI R1, 0
next:
  DEC R2
  JNZ frame
  HLT
lose:
  LDI R3, 255
  OUT R3
  HLT`;

  var CPU_NEEDS = { C1: 'nano', C2: 'nano', C2b: 'nano', C2c: 'lean', C4b: 'lean', C5b: 'lean', C7b: 'lean', C3: 'lean', C4: 'lean', C5: 'lean', C6: 'lean', C7: 'lean', C8: 'lean', C9: 'tiny', C10: 'lean' };

  // Language-neutral wiring recipes for the logic missions (verified by tests/logic.test.js).
  var FORMULA = {
    B1a: 'FA = your packed L4 full adder (A, B, Cin -> S, Cout)\nFA0: A0, B0, Cin = LOW   -> S0, carry0\nFA1: A1, B1, Cin = carry0 -> S1, C   ; Cout of FA1 is the output C\n; 2 x 42 = 84',
    B1: 'Block FA = your L4 full adder (pins A, B, Cin → S, Cout)\nFA0: A0, B0, Cin = LOW\nFA1: A1, B1, Cin = Cout of FA0\nFA2, FA3 the same; C = Cout of FA3; S0..S3 = the S pins',
    B2: 'Block BIT: Q = DFF;  D_in = (D AND LD) OR (Q AND NOT LD)\nfour BIT blocks, all sharing LD and CLK',
    B2b: 'Y0 = NOT A0\nY1 = A1 XOR A0\nc2 = A1 AND A0          ; both lower bits are 1\nY2 = A2 XOR c2\nc3 = A2 AND c2          ; reuse c2\nY3 = A3 XOR c3          ; 6 gates = 50 transistors',
    B3: 'RST ends up in every D input:\nD0 = NOR(Q0, RST)\nD1 = (Q1 XOR Q0) AND NOT RST\nD2 = (Q2 XOR (Q1 AND Q0)) AND NOT RST\nD3 = (Q3 XOR (Q2 AND Q1 AND Q0)) AND NOT RST',
    B3b: 'p = A XOR B;  sum = p XOR Cin;  g = A AND B;  o = A OR B\nlow  = mux(OP0; sum, g)    ; OP1 = 0: sum or AND\nhigh = mux(OP0; o, p)      ; OP1 = 1: OR or XOR\nY    = mux(OP1; low, high)\nCout = g OR (p AND Cin)\n; mux(S; a, b) = (a AND NOT S) OR (b AND S); make the NOTs once',
    B4: 'Slice(A, B, Cin, OP1, OP0): p = A XOR B;  sum = p XOR Cin;  g = A AND B;  o = A OR B\nY = mux(OP1; mux(OP0; sum, g), mux(OP0; o, p));  Cout = g OR (p AND Cin)\nfour slices; carry chain from bit 0 (Cin = LOW)',
    B5: 'dec_k = AND of A1/A0 (or their NOTs);  SEL_k = WE AND dec_k\nCELL(D, SEL, CLK): DFF with D_in = (Q AND NOT SEL) OR (D AND SEL)\nQ = OR over k of (cell_k AND dec_k)',
    B6: 'Slice(A, B, Cin, SUBMODE): bb = B XOR SUBMODE;  p = A XOR bb;  sum = p XOR Cin;  cout = (A AND bb) OR (p AND Cin)\nSUBMODE = (OP = 001);  Cin of slice 0 = SUBMODE;  Y arith = sum;  borrow: C = NOT cout when subtracting, cout when adding\nlogic: AND / OR / XOR per bit; Y = pick by OP (000/001 sum, 010 AND, 011 OR, 100 XOR, else 0);  C = (OP=000 AND cout) OR (OP=001 AND NOT cout)',
    T0: 'Y = NOT A',
    L1: 'Y = A AND B',
    L1b: 'Y = NAND(A, A)   (both inputs tied to A)',
    L1c: 'N = NAND(A, B)       ; NOT (A AND B)\nY = NAND(N, N)       ; NOT of that = A AND B; 2 x 4 = 8',
    L1d: 'P = NAND(A, A)       ; NOT A\nQ = NAND(B, B)       ; NOT B\nY = NAND(P, Q)       ; 1 unless both P and Q are 1; 3 x 4 = 12',
    L2: 'N = NAND(A, B)       ; gate 1: inputs A and B\nP = NAND(A, N)       ; gate 2: inputs A and N\nQ = NAND(B, N)       ; gate 3: inputs B and N\nY = NAND(P, Q)       ; gate 4: output goes to the lamp\n; N feeds BOTH gate 2 and gate 3\n; A=0 B=1: N=1, P=1, Q=0, Y=1    A=1 B=1: N=0, P=1, Q=1, Y=0',
    L2b: 'N = NAND(A, B)\nP = NAND(A, N)\nQ = NAND(B, N)\nX = NAND(P, Q)        ; this is XOR\nY = NAND(X, X)        ; NOT X = XNOR; 5 x 4 = 20',
    L3: 'S = A XOR B        ; 12 transistors\nC = A AND B        ; 6 transistors (A and B each feed both gates)\n; check 1+1: S=0, C=1 (binary 10)',
    L3b: 'D  = A XOR B          ; 12\nNA = NOT A            ; 2\nBo = NA AND B         ; 6  (borrow only for 0 - 1)\n; check 0 - 1: D = 1, Bo = 1',
    L4: 'X = A XOR B               ; half adder 1: partial sum\nG = A AND B               ; half adder 1: carry\nS = X XOR Cin             ; half adder 2: final sum\nH = X AND Cin             ; half adder 2: carry\nCout = G OR H             ; either carry leaves the adder\n; X feeds both the XOR and the AND of half adder 2\n; 1+1+0: X=0 S=0 G=1 H=0 Cout=1 (10)    1+1+1: X=0 S=1 G=1 H=0 Cout=1 (11)    1+0+1: X=1 S=0 G=0 H=1 Cout=1 (10)',
    L5: 'N = NOT S                  ; 2 transistors\nP = A AND N                ; passes A when S=0\nQ = B AND S                ; passes B when S=1\nY = P OR Q                 ; exactly one side can be 1\n; S feeds both the NOT and the second AND',
    L5b: 'N  = NOT S\nY0 = A AND N          ; the signal leaves on output 0\nY1 = A AND S          ; ... or on output 1\n; 2 + 6 + 6 = 14',
    L6: 'N1 = NOT A1,  N0 = NOT A0     ; made once, reused\nY0 = NOR(A1, A0)               ; 00 -> Y0 (one 4-transistor gate)\nY1 = N1 AND A0                 ; 01 -> Y1\nY2 = A1 AND N0                 ; 10 -> Y2\nY3 = A1 AND A0                 ; 11 -> Y3',
    L7: 'P = A AND B               ; both A and B on\nQ = A OR B                ; at least one of A, B on\nR = C AND Q               ; C plus one of them\nY = P OR R                ; 4 gates x 6 = 24',
    L7b: 'P = D2 OR D1           ; 10..15 all have D2 or D1 set (8 and 9 do not)\nY = D3 AND P           ; and the top bit; 6 + 6 = 12\n; D0 is never needed',
    L7c: 'Y1 = I3 OR I2\nN2 = NOT I2\nT  = N2 AND I1\nY0 = I3 OR T           ; I3 wins; I1 counts only when I2 is off\nV  = Y1 OR (I1 OR I0)  ; any button at all\n; 6 + (2 + 6 + 6) + (6 + 6) = 32',
    L7d: 'E1 = XNOR(A1, B1)        ; high bits equal\nE0 = XNOR(A0, B0)        ; low bits equal\nEQ = E1 AND E0           ; 3 gates = 30 transistors',
    L8: 'E1 = XNOR(A1, B1)        ; high bits equal\nE0 = XNOR(A0, B0)        ; low bits equal\nEQ = E1 AND E0\nGT = (A1 AND (NOT B1)) OR (E1 AND A0 AND (NOT B0))   ; high bit decides, low bit breaks ties\nLT = NOR(GT, EQ)         ; neither bigger nor equal',
    L9: 'X = A XOR B\nY = C XOR D\nP = X XOR Y               ; 3 x 12 = 36, two gates deep (a chain would be three)',
    L9b: 'B2 = G2                ; a plain wire from G2 to B2\nB1 = G2 XOR G1         ; 12\nB0 = B1 XOR G0         ; 12, reuses B1\n; each bit = previous binary bit XOR this Gray bit',
    S1: 'Q    = NOR(R, Qbar)       ; gate 1: inputs R and the other gate\'s output\nQbar = NOR(S, Q)          ; gate 2: inputs S and gate 1\'s output\n; S=1 -> Q=1 and it stays after S=0;  R=1 -> Q=0 and it stays;  S=R=1 is forbidden',
    S1b: 'ND = NOT D\nS  = NAND(D, E)        ; low only when D = 1 and E = 1\nR  = NAND(ND, E)       ; low only when D = 0 and E = 1\nQ  = NAND(S, Qb)       ; cross-coupled NAND latch\nQb = NAND(R, Q)\n; E = 0 makes S = R = 1, so the latch just remembers',
    S2: 'D = T XOR Q             ; T=0 keeps Q, T=1 flips it\nQ = DFF(D, CLK)          ; wire Q back into the XOR   (20 + 12 = 32)',
    S3: 'D0 = NOT Q0              ; low bit flips every tick\nD1 = Q1 XOR Q0           ; high bit flips when Q0 = 1\nQ0 = DFF(D0, CLK)   Q1 = DFF(D1, CLK)   ; 00 01 10 11 00 ...',
    S4: 'Q0 = DFF(D,  CLK)        ; one shared clock for all four\nQ1 = DFF(Q0, CLK)\nQ2 = DFF(Q1, CLK)\nQ3 = DFF(Q2, CLK)        ; 4 x 20 = 80',
    S5: 'Two flip-flops Q0, Q1 (state 00 = green, 01 = yellow, 10 = red)\nG = NOR(Q1, Q0)            ; green lamp\nY = Q0 AND (NOT Q1)       ; yellow lamp\nR = Q1 AND (NOT Q0)       ; red lamp\nD0 = G     D1 = Y         ; green -> 01, yellow -> 10, red -> 00',
  };

  // Small teaching programs; each is run by the tests on Classic-8 with the given input.
  var EXAMPLES = [
    { id: 'countdown', en: 'Count down from N', fa: 'شمارش معکوس از N', input: [3], expect: [3, 2, 1],
      code: '  IN R0           ; read N\nloop:\n  OUT R0          ; print it\n  DEC R0          ; DEC sets the Z flag\n  JNZ loop        ; repeat until R0 = 0\n  HLT\n' },
    { id: 'max2', en: 'If / else: the larger of two numbers', fa: 'اگر / وگرنه: بزرگ‌تر از دو عدد', input: [4, 9], expect: [9],
      code: '  IN R0\n  IN R1\n  CMP R0, R1        ; computes R0 - R1, sets flags only\n  JC second         ; C = 1 means R0 < R1\n  OUT R0            ; R0 >= R1\n  HLT\nsecond:\n  OUT R1\n  HLT\n' },
    { id: 'sum', en: 'Sum an array with a pointer (.data)', fa: 'جمع آرایه با اشاره‌گر (.data)', input: [], expect: [60],
      code: '  .data 0, 3, 10, 20, 30   ; RAM[0]=3 (length), RAM[1..3]=10,20,30\n  LD  R0, [0]       ; n\n  LDI R1, 1         ; pointer\n  LDI R2, 0         ; sum\nloop:\n  LDX R3, [R1]      ; R3 = RAM[R1]\n  ADD R2, R3\n  INC R1\n  DEC R0\n  JNZ loop\n  OUT R2\n  HLT\n' },
    { id: 'sub', en: 'Subroutine with CALL / RET (needs a stack)', fa: 'زیربرنامه با CALL / RET (پشته لازم است)', input: [], expect: [10], needsStack: true,
      code: '  LDI R0, 5\n  CALL double\n  OUT R0\n  HLT\ndouble:\n  ADD R0, R0       ; R0 = R0 * 2\n  RET\n' },
    { id: 'delay', en: 'A delay loop (burn clock cycles)', fa: 'حلقهٔ تأخیر (مصرف کلاک)', input: [], expect: [1, 0], minCycles: 300,
      code: '  LDI R1, 1\n  OUT R1\n  LDI R2, 100\nwait:\n  DEC R2\n  JNZ wait         ; 100 iterations x 6 cycles\n  LDI R1, 0\n  OUT R1\n  HLT\n' }
  ];

  return { CPU: CPU, CPU_NEEDS: CPU_NEEDS, FORMULA: FORMULA, EXAMPLES: EXAMPLES };
});
