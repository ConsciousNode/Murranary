const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const s=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const M=(new Function(s+'\nreturn Murranary;'))();
const rc=require(process.argv[3]);
// (a) REDUCE vs the real recompute.js tallyMask
let x=0x1234567,bad=0;const rnd=()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return x>>>0;};
for(let i=0;i<50000;i++){const n=1+rnd()%8,reg=[];for(let r=0;r<n;r++){const v=rnd();reg.push([v&3,(v>>2)&3,(v>>4)&3,(v>>6)&3]);} if(M.REDUCE(reg)!==rc.tallyMask(reg))bad++;}
console.log('(a) REDUCE vs recompute.js tallyMask, 50k registers len 1-8: mismatches',bad);
// (c) PC netlist in the loop: flip one ADD16 gate, run Fibonacci
const fib=M.assemble(M.EXAMPLE_FIB_ASM).bytes;
function runFib(){const c=new M.MurranaryCPU({disableStorage:true});c.loadProgram(fib);try{c.runUntilFrameOrHalt(100000);}catch(e){return 'threw: '+e.message.slice(0,40);}return JSON.stringify(c.consoleBuf);}
const ok=runFib();const g=M.ALU_NETLISTS.ADD16.gates; let changed=0, n=0;
for(let i=0;i<g.length;i+=7){const o=g[i].op;g[i].op=o==='OR'?'AND':o==='AND'?'OR':o==='MAJ'?'NAND':o==='NAND'?'NOR':'OR';if(runFib()!==ok)changed++;n++;g[i].op=o;}
console.log('(c) ADD16 (PC/address) gate flips that change Fibonacci output:',changed,'/',n, ' baseline', ok);
// SUB16 too
const g2=M.ALU_NETLISTS.SUB16.gates; changed=0;n=0;
for(let i=0;i<g2.length;i+=9){const o=g2[i].op;g2[i].op=o==='OR'?'AND':o==='AND'?'OR':o==='MAJ'?'NAND':o==='NAND'?'NOR':o==='NOT'?'OR':'OR';if(runFib()!==ok)changed++;n++;g2[i].op=o;}
console.log('(c2) SUB16 (stack) gate flips that change Fibonacci output:',changed,'/',n);
