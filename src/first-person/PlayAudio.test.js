'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

// Exercise the actual browser audio helpers without booting the DOM.
const source=fs.readFileSync(require.resolve('./Play.js'),'utf8');
const helpers=['releaseCue','noise','play'].map(name=>{
  const start=source.indexOf('  function '+name+'(');
  assert(start>=0);
  const end=source.indexOf('\n  function ',start+1);
  assert(end>start);
  return source.slice(start,end);
}).join('\n');
const voices=[],nodes=[];
const param=()=>({setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
function node(kind){
  const n={kind,gain:param(),frequency:{},pan:{},disconnects:0,
    connect(to){this.target=to;return to;},disconnect(){this.disconnects++;},
    start(){this.started=true;},stop(){this.stopped=true;}};
  nodes.push(n);if(kind==='source'||kind==='osc')voices.push(n);return n;
}
const effects={},ambience={},opts={sound:true},document={hidden:false};
const sound={currentTime:1,state:'running',createBufferSource:()=>node('source'),
  createGain:()=>node('gain'),createBiquadFilter:()=>node('filter'),
  createStereoPanner:()=>node('pan'),createOscillator:()=>node('osc')};
const context={sound,grain:{},opts,document,master:{},buses:{effects,ambience},clamp:(v,a,b)=>Math.max(a,Math.min(b,v))};
vm.runInNewContext(helpers,context);
for(let i=0;i<3;i++)context.noise(.2,800,.4,-.5,ambience);
context.play([100,200],.2);
assert.equal(voices.length,5);
assert.equal(nodes.length,16);
assert(nodes.every(n=>n.disconnects===0));
assert.equal(nodes[3].target,ambience);
assert.equal(nodes[13].target,effects);
for(const voice of voices.reverse()){
  assert(voice.started&&voice.stopped);
  assert.equal(typeof voice.onended,'function');
  voice.onended();
}
assert(nodes.every(n=>n.disconnects===1),'each completed transient must release all of its nodes');
opts.sound=false;context.noise(.2,800,.4);context.play([100]);
assert.equal(voices.length,5);
console.log('Transient combat, footfall and cue audio nodes are released after playback.');

// Queued inputs while suspended must not build up transient voices to
// play all at once when the user returns to the dungeon.
opts.sound=true;document.hidden=true;
context.noise(.2,800,.4);context.play([100,200]);
assert.equal(voices.length,5,'Do not queue sounds while the tab is hidden');
assert.equal(nodes.length,16,'Hidden cues must not allocate audio nodes');
document.hidden=false;context.noise(.2,800,.4);context.play([100]);
assert.equal(voices.length,7,'Visible cues resume normally');
// Direct brother cues and ambient calls must respect the same gate.
const sceneStart=source.indexOf('  function soundscape(){');
const sceneEnd=source.indexOf('  async function setAudioActive(',sceneStart);
const chimeStart=source.indexOf('  function chime(fx){');
const chimeEnd=source.indexOf('  const paths=',chimeStart);
let signals=0;
const world={document,opts,sound,buses:{effects,ambience},g:{allies:4},
  air:{gain:{setTargetAtTime(){throw Error('Hidden ambience updated');}}},
  MacarScore:{signal(){signals++;}}};
vm.runInNewContext(source.slice(sceneStart,sceneEnd)+source.slice(chimeStart,chimeEnd),world);
document.hidden=true;world.soundscape();world.chime({speech:{brother:1}});
assert.equal(signals,0,'No hidden brother call');
document.hidden=false;world.chime({speech:{brother:1}});
assert.equal(signals,1,'Visible brother call preserved');
console.log('Hidden tab cues suppressed without changing the visible mix.');

// A device interruption may invalidate one node before the rest of its cue ends.
for(const [cue,kinds] of [
  [()=>context.noise(.2,800,.4),['source','gain','filter','pan']],
  [()=>context.play([100]),['osc','gain']]
]){
  for(const fault of kinds){
    const start=nodes.length;
    cue();
    const group=nodes.slice(start);
    assert.deepEqual(group.map(n=>n.kind),kinds);
    const broken=group.find(n=>n.kind===fault);
    broken.disconnect=()=>{broken.disconnects++;throw Error('already disconnected');};
    const voice=voices.at(-1);
    assert(voice.started&&voice.stopped);
    assert.doesNotThrow(()=>voice.onended(),fault);
    assert(group.every(n=>n.disconnects===1),'Attempt every disconnect after '+fault+' failure');
  }
}
