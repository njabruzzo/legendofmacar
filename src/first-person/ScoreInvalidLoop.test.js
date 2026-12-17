'use strict';
const assert=require('node:assert/strict');
const {create}=require('./Score');
async function check(create,invalid){
  const clips=[{duration:64,length:8,sampleRate:8,numberOfChannels:1},
    {duration:64,length:8,sampleRate:8,numberOfChannels:1,...invalid}];
  for(const clip of clips)clip.getChannelData=()=>new Float32Array(clip.length);
  let decoded=0,orchestraStarts=0,synthStarts=0;
  function node(){
    const param={setValueAtTime(){},linearRampToValueAtTime(){},
      exponentialRampToValueAtTime(){},setTargetAtTime(){}};
    return {connect(dest){return dest;},disconnect(){},gain:param,frequency:param,
      delayTime:{},detune:{},setPeriodicWave(){},start(){synthStarts++;},stop(){}};
  }
  const ctx={currentTime:0,async decodeAudioData(){return clips[decoded++];},
    createGain:node,createOscillator:node,createDelay:node,createBiquadFilter:node,
    createPeriodicWave:()=>({}),createBufferSource(){
      return {...node(),start(){orchestraStarts++;}};
    }};
  const player=create(ctx,node());player.update('battle');
  const ready=await player.ready;
  return {ready,orchestraStarts,synthStarts};
}
(async()=>{
  const originalFetch=globalThis.fetch;
  const originalWarn=console.warn;
  globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)});
  console.warn=()=>{};
  try{
    for(const invalid of [{duration:0,length:0},{duration:.125,length:1},{duration:NaN},{sampleRate:0}]){
      const actual=await check(create,invalid);
      assert.equal(actual.ready,false,'Unusable audio should trigger fallback');
      assert.equal(actual.orchestraStarts,0,'Do not start invalid orchestra');
      assert(actual.synthStarts>0,'Fallback must schedule notes');
    }
    assert.deepEqual(await check(create,{}),{ready:true,orchestraStarts:2,synthStarts:0});
  }finally{globalThis.fetch=originalFetch;console.warn=originalWarn;}
})().catch(err=>{console.error(err);process.exitCode=1;});
