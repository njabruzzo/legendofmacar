'use strict';
const assert=require('node:assert/strict');
const {synth,signal}=require('./Score');
function fixture(stereo){
  const voices=[],panners=[];
  const param=()=>({setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}});
  function node(){
    return {gain:param(),frequency:param(),delayTime:{},detune:{},pan:{},connections:[],disconnected:0,
      connect(dest){this.connections.push(dest);return dest;},disconnect(){this.disconnected++;},setPeriodicWave(){},start(){},stop(){}};
  }
  const ctx={currentTime:0,createGain:node,createBiquadFilter:node,createDelay:node,createPeriodicWave:()=>({}),
    createOscillator(){const n=node();voices.push(n);return n;}};
  if(stereo)ctx.createStereoPanner=()=>{const n=node();panners.push(n);return n;};
  return {ctx,voices,panners,output:node()};
}
function finish(f,voices){
  assert(voices.length>0);
  for(const voice of voices){
    const envelope=voice.connections[0];
    assert.equal(voice.disconnected,0);
    assert.equal(envelope.disconnected,0);
    assert.equal(typeof voice.onended,'function','Each finite voice owns cleanup');
    voice.onended();
    assert.equal(voice.disconnected,1);
    assert.equal(envelope.disconnected,1);
  }
  assert.equal(f.output.disconnected,0,'Never disconnect shared output');
}
for(const stereo of [false,true]){
  const f=fixture(stereo);
  synth(f.ctx,f.output).update('battle');
  finish(f,f.voices.slice());
  const before=f.voices.length;
  signal(f.ctx,f.output,1,0,1,true);
  finish(f,f.voices.slice(before));
  const taps=f.voices.length;
  signal(f.ctx,f.output,0,.4);
  const group=f.voices.slice(taps);
  assert.equal(group.length,9);
  finish(f,group.slice(0,8));
  if(stereo)assert.equal(f.panners[0].disconnected,0,'Keep pan until final tap ends');
  finish(f,group.slice(8));
  if(stereo)assert.equal(f.panners[0].disconnected,1);
}
