// (d) Does test 7e prove a wall kick? Disable every kick except "no offset" and rerun that test's steps.
const fs=require('fs');let html=fs.readFileSync(process.argv[2],'utf8');
html=html.replace('tied kick_dx[] = { 4, 3, 5, 2, 6, 4, 3, 5 };','tied kick_dx[] = { 4, 4, 4, 4, 4, 4, 4, 4 };').replace('tied kick_dy[] = { 4, 4, 4, 4, 4, 3, 3, 3 };','tied kick_dy[] = { 4, 4, 4, 4, 4, 4, 4, 4 };');
const s=html.match(/<script>([\s\S]*?)<\/script>/)[1];const M=(new Function(s+'\nreturn Murranary;'))();
const bytes=M.assemble(M.compileSafePass(M.GAME_SAFEFALL_SRC)).bytes;
function cells(cpu,mode){const out=[];for(let r=0;r<20;r++)for(let c=0;c<10;c++){const px=55+c*5,py=10+r*5;const center=cpu.mem[M.SCREEN_BASE+(py+1)*160+px+1];if(center===mode)out.push([c,r]);}return out;}
function step(cpu,k){for(const x of k)cpu.setKeyDown(x);cpu.advanceFrame();cpu.runUntilFrameOrHalt(200000);for(const x of k)cpu.setKeyUp(x);}
const cpu=new M.MurranaryCPU({disableStorage:true});cpu.refreshEntropy(0x13572468);cpu.loadProgram(bytes);cpu.runUntilFrameOrHalt(500000);
step(cpu,['KeyX']);for(let m=0;m<6;m++)step(cpu,['ArrowLeft']);const before=cells(cpu,2);step(cpu,['KeyX']);const after=cells(cpu,2);
console.log('with kicks disabled: before',JSON.stringify(before),'after',JSON.stringify(after),'test 7e would', JSON.stringify(before)!==JSON.stringify(after)&&after.length===4?'STILL PASS (does not prove a kick)':'FAIL (kick is load-bearing)');
