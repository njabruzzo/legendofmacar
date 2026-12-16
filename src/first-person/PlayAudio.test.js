'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

// Exercise the actual browser audio helpers without booting the DOM.
const source=fs.readFileSync(require.resolve('./Play.js'),'utf8');
const helpers=['noise','play'].map(name=>{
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
const effects={},ambience={},opts={sound:true};
const sound={currentTime:1,state:'running',createBufferSource:()=>node('source'),
  createGain:()=>node('gain'),createBiquadFilter:()=>node('filter'),
  createStereoPanner:()=>node('pan'),createOscillator:()=>node('osc')};
const context={sound,grain:{},opts,master:{},buses:{effects,ambience},clamp:(v,a,b)=>Math.max(a,Math.min(b,v))};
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
