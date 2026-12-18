'use strict';
const assert=require('node:assert/strict');
const {create}=require('./Score');
async function check(create,invalid,first={}){
  const clips=[{duration:64,length:8,sampleRate:8,numberOfChannels:1,...first},
    {duration:64,length:8,sampleRate:8,numberOfChannels:1,...invalid}];
  for(const clip of clips)clip.getChannelData=ch=>{
    const data=new Float32Array(clip.length);
    data[0]=clip.samples?.[ch]??clip.sample??.2;
    if(clip.interior&&ch===clip.interior.channel)data[3]=clip.interior.sample;
    return data;
  };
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
    for(const invalid of [{duration:0,length:0},{duration:.125,length:1},{duration:NaN},{sampleRate:0},
      {sample:0},{sample:1e-8},{sample:NaN},{numberOfChannels:0},
      {interior:{channel:0,sample:NaN}},{interior:{channel:0,sample:Infinity}},
      {numberOfChannels:2,samples:[.2,0],interior:{channel:1,sample:-Infinity}}]){
      const actual=await check(create,invalid);
      assert.equal(actual.ready,false,'Unusable audio should trigger fallback');
      assert.equal(actual.orchestraStarts,0,'Do not start invalid orchestra');
      assert(actual.synthStarts>0,'Fallback must schedule notes');
    }
    const silentFirst=await check(create,{},{sample:0});
    assert.equal(silentFirst.ready,false,'Silent exploration must also trigger fallback');
    assert.equal(silentFirst.orchestraStarts,0);
    assert(silentFirst.synthStarts>0);
    assert.deepEqual(await check(create,{}),{ready:true,orchestraStarts:2,synthStarts:0});
    assert.deepEqual(await check(create,{numberOfChannels:2,samples:[0,.2]}),
      {ready:true,orchestraStarts:2,synthStarts:0});
  }finally{globalThis.fetch=originalFetch;console.warn=originalWarn;}
})().catch(err=>{console.error(err);process.exitCode=1;});
