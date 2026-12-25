const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
let now=0,tick,played=[],timer;
class Audio {
 constructor(src){this.src=src}
 play(){played.push(this);return Promise.resolve()}
 pause(){this.paused=true}
}
const caption={hidden:true,textContent:''},meter={textContent:'0'};
const env={Audio,performance:{now:()=>now},setInterval:f=>{tick=f},setTimeout:f=>{timer=f;return 1},clearTimeout(){},document:{querySelector:s=>s==='#dialogueCaption'?caption:meter}};
vm.createContext(env);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../milestones.js'),'utf8'),env);
for(let i=0;i<100;i++){now+=100;env.SlapMilestones.hit('USA',true)}
assert.equal(meter.textContent,'100');
for(let i=0;i<4;i++){assert(played[i].src.endsWith('milestone-'+[10,20,30,50][i]+'.wav'));played[i].onended()}
assert.equal(played.length,4);assert(caption.textContent.includes('victory lap'));timer();
now+=60001;tick();assert.equal(meter.textContent,'0');
for(let i=0;i<10;i++)env.SlapMilestones.hit('USA',true);
assert.equal(played.length,5);
env.SlapMilestones.stop();assert(played[4].paused);assert(caption.hidden);
console.log('Milestone thresholds, queue, reset and mute passed.');
