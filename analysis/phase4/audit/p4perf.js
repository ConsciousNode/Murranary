const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];const M=(new Function(s+'\nreturn Murranary;'))();
const bytes=M.assemble(M.compileSafePass(M.GAME_SAFEFALL_SRC)).bytes;
const cpu=new M.MurranaryCPU({disableStorage:true});cpu.refreshEntropy(0x42424242);cpu.loadProgram(bytes);cpu.runUntilFrameOrHalt(500000);
function fr(k){for(const x of k)cpu.setKeyDown(x);const i0=cpu.instrCount,t=process.hrtime.bigint();cpu.advanceFrame();cpu.runUntilFrameOrHalt(200000);const ms=Number(process.hrtime.bigint()-t)/1e6;for(const x of k)cpu.setKeyUp(x);return [cpu.instrCount-i0,ms];}
let idle=[0,0];for(let i=0;i<60;i++){const r=fr([]);idle[0]+=r[0];idle[1]+=r[1];}
console.log('60 idle/gravity frames:',idle[0],'instr,',idle[1].toFixed(0),'ms');
for(const k of [['ArrowLeft'],['KeyX'],['Space']]){const r=fr(k);console.log(k[0],'frame:',r[0],'instr,',r[1].toFixed(1),'ms');}
