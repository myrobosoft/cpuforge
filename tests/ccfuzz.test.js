// Stress fuzz v2: functions (pure + emitting), nested calls, loops with break/continue, do/while, arrays, compound ops, both chips.
'use strict';
// Stress fuzz for the C compiler (both chips): random programs with functions, nested calls, loops with break/continue,
// do/while, arrays, compound assignments, many variables (register spills) and forced long jumps, each compared with a JS oracle.
const test = require('node:test'), assert = require('node:assert');
const Cc = require('../src/cc.js'), AVR = require('../src/avr.js'), ARM = require('../src/arm.js');
function lcg(seed){let a=seed>>>0;return()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a>>>8}}
const BIN=[['||',1],['&&',2],['|',3],['^',4],['&',5],['==',6],['!=',6],['<',7],['<=',7],['>',7],['>=',7],['<<',8],['>>',8],['+',9],['-',9],['*',10],['/',10],['%',10]],PR=Object.fromEntries(BIN);
let MANY = false, LONG = false, VARS = 'xyz';
let FN=[]; // generated functions: {name, params:[..], body expr}
function gE(r,d,vars,fnsAvail){
  if(d<=0||r()%5===0){const k=r()%4;return k===0?{t:'n',v:[0,1,2,3,7,8,9,15,16,100,127,128,200,254,255][r()%15]}:{t:'v',n:vars[r()%vars.length]}}
  const k=r()%14;
  if(k===0)return{t:'u',op:['-','~','!'][r()%3],e:gE(r,d-1,vars,fnsAvail)};
  if(k===1)return{t:'c',c:gE(r,d-1,vars,fnsAvail),a:gE(r,d-1,vars,fnsAvail),b:gE(r,d-1,vars,fnsAvail)};
  if(k===2&&fnsAvail.length){const f=fnsAvail[r()%fnsAvail.length];return{t:'f',f,args:f.params.map(()=>gE(r,d-1,vars,fnsAvail))}}
  if(k===3){const ix=gE(r,d-1,vars,fnsAvail);return{t:'ix',e:ix}} // arr[(e)&3]
  const o=BIN[r()%BIN.length];return{t:'b',op:o[0],a:gE(r,d-1,vars,fnsAvail),b:gE(r,d-1,vars,fnsAvail)}
}
function show(e,outer){
  switch(e.t){case'n':return String(e.v);case'v':return e.n;
   case'u':return e.op+(e.e.t==='u'?'('+show(e.e,11)+')':show(e.e,11));
   case'f':return e.f.name+'('+e.args.map(a=>show(a,0)).join(', ')+')';
   case'ix':return 'arr['+'('+show(e.e,0)+') & 3]';
   case'c':{const s=show(e.c,1)+' ? '+show(e.a,0)+' : '+show(e.b,0);return outer>0?'('+s+')':s}}
  const p=PR[e.op],s=show(e.a,p)+' '+e.op+' '+show(e.b,p+1);return p<outer?'('+s+')':s}
function ev(e,env,st){
  switch(e.t){case'n':return e.v;case'v':return env[e.n];
   case'u':{const x=ev(e.e,env,st);return e.op==='-'?(256-x)&255:e.op==='~'?x^255:+(x===0)}
   case'c':return ev(e.c,env,st)?ev(e.a,env,st):ev(e.b,env,st);
   case'ix':return st.arr[ev(e.e,env,st)&3];
   case'f':{const args=e.args.map(a=>ev(a,env,st));const fe={};e.f.params.forEach((p,i)=>fe[p]=args[i]);return ev(e.f.body,fe,st)}}
  const a=ev(e.a,env,st);
  if(e.op==='&&')return +(a!==0&&ev(e.b,env,st)!==0);if(e.op==='||')return +(a!==0||ev(e.b,env,st)!==0);
  const b=ev(e.b,env,st);
  switch(e.op){case'+':return(a+b)&255;case'-':return(a-b)&255;case'*':return(a*b)&255;case'/':return b===0?255:Math.floor(a/b);case'%':return b===0?a:a%b;
   case'&':return a&b;case'|':return a|b;case'^':return a^b;case'<<':return b>=8?0:(a<<b)&255;case'>>':return b>=8?0:a>>b;
   case'==':return+(a===b);case'!=':return+(a!==b);case'<':return+(a<b);case'<=':return+(a<=b);case'>':return+(a>b);case'>=':return+(a>=b)}}
// statements
function gS(r,d,ctx,fns){
  const v=()=>VARS[r()%VARS.length],ex=()=>gE(r,2,VARS.split(''),fns),k=r()%(d>0?13:6);
  if(k<=1)return{t:'as',lv:v(),op:['=','+=','-=','&=','|=','^=','*=','/=','%=','<<=','>>='][r()%11],e:ex()};
  if(k===2)return{t:'id',lv:v(),op:['++','--'][r()%2]};
  if(k===3)return{t:'aa',i:ex(),op:['=','+=','^=','-='][r()%4],e:ex()};
  if(k===4)return{t:'em',e:ex()};
  if(k===5)return{t:'as',lv:v(),op:'=',e:ex()};
  if(k<=7)return{t:'if',c:ex(),a:blk(r,d-1,ctx,fns),b:r()%2?blk(r,d-1,ctx,fns):null};
  if(ctx.depth<2&&k<=10){const dep=ctx.depth;ctx.depth++;const s={t:['for','dow','wh'][r()%3],n:1+r()%4,dep,body:blk(r,d-1,ctx,fns)};ctx.depth--;return s}
  if(ctx.depth>0&&k===11)return{t:r()%2?'brk':'cnt',c:ex()};
  return{t:'if',c:ex(),a:blk(r,d-1,ctx,fns),b:null}}
function blk(r,d,ctx,fns){const n=1+r()%3,o=[];for(let i=0;i<n;i++)o.push(gS(r,d,ctx,fns));return o}
function pr(list,ind){return list.map(s=>{const p=ind+'  ',I='i'+s.dep;
  switch(s.t){
   case'as':return ind+s.lv+' '+s.op+' '+show(s.e,0)+';\n';
   case'id':return ind+s.lv+s.op+';\n';
   case'aa':return ind+'arr[('+show(s.i,0)+') & 3] '+s.op+' '+show(s.e,0)+';\n';
   case'em':return ind+'emit('+show(s.e,0)+');\n';
   case'if':return ind+'if ('+show(s.c,0)+') {\n'+pr(s.a,p)+ind+'}'+(s.b?' else {\n'+pr(s.b,p)+ind+'}':'')+'\n';
   case'for':return ind+'for ('+I+' = 0; '+I+' < '+s.n+'; '+I+'++) {\n'+pr(s.body,p)+ind+'}\n';
   case'wh':return ind+I+' = '+s.n+';\n'+ind+'while ('+I+') {\n'+ind+'  '+I+'--;\n'+pr(s.body,p)+ind+'}\n';
   case'dow':return ind+I+' = '+s.n+';\n'+ind+'do {\n'+ind+'  '+I+'--;\n'+pr(s.body,p)+ind+'} while ('+I+');\n';
   case'brk':return ind+'if ('+show(s.c,0)+') break;\n';
   case'cnt':return ind+'if ('+show(s.c,0)+') continue;\n'}}).join('')}
class Brk{};class Cnt{};
function ex(list,env,st){for(const s of list){const val=e=>ev(e,env,st);
  switch(s.t){
   case'as':{const v=val(s.e),cur=env[s.lv];env[s.lv]=s.op==='='?v:cmp(s.op[0]==='<'||s.op[0]==='>'?s.op.slice(0,2):s.op[0],cur,v);break}
   case'id':env[s.lv]=(env[s.lv]+(s.op==='++'?1:255))&255;break;
   case'aa':{const ix=val(s.i)&3,v=val(s.e),cur=st.arr[ix];st.arr[ix]=s.op==='='?v:cmp(s.op[0],cur,v);break}
   case'em':st.out.push(val(s.e));break;
   case'if':if(val(s.c))ex(s.a,env,st);else if(s.b)ex(s.b,env,st);break;
   case'for':for(let i=0;i<s.n;i++){try{ex(s.body,env,st)}catch(x){if(x instanceof Brk)break;if(x instanceof Cnt)continue;throw x}}break;
   case'wh':{let n=s.n;while(n){n--;try{ex(s.body,env,st)}catch(x){if(x instanceof Brk)break;if(x instanceof Cnt)continue;throw x}}break}
   case'dow':{let n=s.n;do{n--;try{ex(s.body,env,st)}catch(x){if(x instanceof Brk)break;if(x instanceof Cnt)continue;throw x}}while(n);break}
   case'brk':if(val(s.c))throw new Brk;break;case'cnt':if(val(s.c))throw new Cnt;break}}}
function cmp(op,a,b){switch(op){case'+':return(a+b)&255;case'-':return(a-b)&255;case'*':return(a*b)&255;case'/':return b===0?255:Math.floor(a/b);case'%':return b===0?a:a%b;case'&':return a&b;case'|':return a|b;case'^':return a^b;case'<<':return b>=8?0:(a<<b)&255;case'>>':return b>=8?0:a>>b}}
// NOTE: `continue` inside while/do-while jumps to the condition in C. In our oracle `wh`/`dow` decrement happens at top of body so semantics match.
const targets=['avr','arm'];let bad=0,tested=0,skipped=0;
function mk(seed){const r=lcg(seed);
  const fns=[];const nf=r()%3;
  for(let i=0;i<nf;i++){const f={name:'f'+i,params:['a','b','c'].slice(0,1+r()%3)};f.body=gE(r,3,f.params,fns.slice());fns.push(f)}
  const ctx={depth:0},prog=blk(r,2,ctx,fns);
  let src=(MANY?'uint8_t g1 = 3, g2;\n':'')+'uint8_t arr[4];\nvoid emit(uint8_t v) { PORTB = v; }\n';
  fns.forEach(f=>{src+='uint8_t '+f.name+'('+f.params.map(p=>'uint8_t '+p).join(', ')+') { return '+show(f.body,0)+'; }\n'});
  src+='void main() {\n  uint8_t x = PINB, y = PINB, z = PINB, i0, i1, i2;\n'+(MANY?'  uint8_t u = 5, v = 6, w = 7, k = 8, l = 9, m = 10, n = 11;\n':'')+pr(prog,'  ')+(MANY?'  PORTB = u; PORTB = v; PORTB = w; PORTB = k; PORTB = l; PORTB = m; PORTB = n;\n':'')+'  PORTB = x; PORTB = y; PORTB = z; PORTB = arr[0]; PORTB = arr[1]; PORTB = arr[2]; PORTB = arr[3];\n}\n';
  return{src,prog,fns}}
const INP=[[0,0,0],[1,255,128],[255,1,2],[200,100,7],[3,0,255],[17,33,250]];
function fuzz(SEEDS,BASE,many,long){MANY=many;LONG=long;VARS=many?'xyzuvwklmn':'xyz';bad=0;tested=0;skipped=0;const msgs=[];
for(let n=0;n<SEEDS;n++){const {src,prog,fns}=mk(BASE*100000+n);
  for(const T of targets){const c=Cc.compile(src,T,{forceLong:LONG});
    if(!c.ok){if(['division0','bounds','complexidx'].includes(c.errors[0].code)){skipped++;continue}bad++;msgs.push('COMPILE FAIL '+T+' '+JSON.stringify(c.errors[0])+'\n'+src);continue}
    const a=(T==='arm'?ARM:AVR).assemble(c.asm);if(!a.ok){bad++;msgs.push('ASM FAIL '+T+' '+a.errors[0].en+' line '+a.errors[0].line+'\n'+src);continue}
    for(const inp of INP){const m=T==='arm'?new ARM.Machine(a.bytes,{input:inp}):new AVR.Machine(a.flash,{input:inp});const rr=m.run(3000000);
      const env={x:inp[0],y:inp[1],z:inp[2],u:5,v:6,w:7,k:8,l:9,m:10,n:11},st={arr:[0,0,0,0],out:[]};ex(prog,env,st);
      const want=st.out.concat(MANY?[env.u,env.v,env.w,env.k,env.l,env.m,env.n]:[],[env.x,env.y,env.z],st.arr),got=m.out.map(o=>o.v);tested++;
      if(rr.reason!=='halt'||JSON.stringify(want)!==JSON.stringify(got)){bad++;msgs.push('MISMATCH '+T+' inputs '+inp+' reason '+rr.reason+' '+(m.error||'')+'\nwant '+JSON.stringify(want)+'\ngot  '+JSON.stringify(got)+'\n'+src);break}}}}
return{bad,tested,skipped,msgs}}


const MODES = [['few registers', false, false, 1], ['many variables (spills)', true, false, 2], ['forced long jumps (AVR)', false, true, 3], ['many variables + long jumps', true, true, 4]];
MODES.forEach(([name, many, long, base]) => test('C fuzz: ' + name + ' — compiled code == JS oracle on both chips', () => {
  const r = fuzz(110, 900 + base, many, long);
  assert.strictEqual(r.bad, 0, r.msgs.slice(0, 2).join('\n---\n'));
  assert.ok(r.tested > 1000, 'enough runs: ' + r.tested + ' (skipped ' + r.skipped + ')');
}));

// regression: arguments that are expressions (not just variables or constants) must work for register AND memory parameters (ARM crashed on f(a + 1))
test('C: calls with expression arguments, on both chips', () => {
  const src = 'uint8_t f(uint8_t p, uint8_t q) { return p * 3 + q; }\nvoid main() {\n  uint8_t a = PINB, t[3];\n  t[1] = 9;\n  PORTB = f(a + 1, t[1] - a);\n  PORTB = f(t[1], a << 1);\n  PORTB = f(f(a, 1), f(2, a));\n}\n';
  ['avr', 'arm'].forEach(T => {
    const c = Cc.compile(src, T); assert.ok(c.ok, T + JSON.stringify(c.errors)); const a = (T === 'arm' ? ARM : AVR).assemble(c.asm); assert.ok(a.ok);
    const m = T === 'arm' ? new ARM.Machine(a.bytes, { input: [4] }) : new AVR.Machine(a.flash, { input: [4] }); m.run(100000);
    const f = (p, q) => (p * 3 + q) & 255; assert.deepStrictEqual(m.out.map(o => o.v), [f(5, 5), f(9, 8), f(f(4, 1), f(2, 4))], T);
  });
});
test('C: the compiler never throws, even for strange input', () => {
  ['', '}', 'void main(', 'void main() { for (;;) }', '\u0000', 'uint8_t', 'void main() { a[ }', '#define', 'void main() { return 1 2; }'].forEach(src => {
    ['avr', 'arm'].forEach(T => { const c = Cc.compile(src, T); assert.strictEqual(typeof c.ok, 'boolean', src); if (!c.ok) assert.ok(c.errors[0].code, src); });
  });
  assert.ok(!Cc.compile(undefined, 'avr').ok);
});
