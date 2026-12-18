'use strict';
const assert=require('node:assert/strict');
const {create}=require('./Score');
async function check(create,invalid,first={}){
  const clips=[{duration:64,length:8,sampleRate:8,numberOfChannels:1,...first},
    {duration:64,length:8,sampleRate:8,numberOfChannels:1,...invalid}];
  for(const clip of clips)clip.getChannelData=ch=>{
    const data=new Float32Array(clip.length);
    data.fill(clip.dc?.[ch]??0);
    data[0]=clip.samples?.[ch]??clip.sample??clip.dc?.[ch]??.2;
    if(clip.interior&&ch===clip.interior.channel)data[clip.interior.index??3]=clip.interior.sample;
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
      {sample:0},{dc:[.25]},{dc:[-.25]},{numberOfChannels:2,dc:[.25,-.25]},{sample:1e-8},{sample:NaN},{numberOfChannels:0},
      {interior:{channel:0,sample:NaN}},{interior:{channel:0,sample:Infinity}},
      {numberOfChannels:2,samples:[.2,0],interior:{channel:1,sample:-Infinity}}]){
      const actual=await check(create,invalid);
      assert.equal(actual.ready,false,'Unusable audio should trigger fallback');
      assert.equal(actual.orchestraStarts,0,'Do not start invalid orchestra');
      assert(actual.synthStarts>0,'Fallback must schedule notes');
    }
    // Advance the clock between blocks. The late fault must still stop both tracks.
    const clock=globalThis.performance,scheduler=globalThis.scheduler;
    let yields=0,now=0;
    try{
      globalThis.performance={now:()=>now+=5};
      globalThis.scheduler={async yield(){yields++;}};
      const long={duration:64,sampleRate:4096,length:64*4096};
      const late=await check(create,{...long,interior:{channel:0,index:200000,sample:NaN}});
      assert(yields>=4);
      assert(!late.ready&&late.orchestraStarts===0&&late.synthStarts>0);
      assert.deepEqual(await check(create,long),{ready:true,orchestraStarts:2,synthStarts:0});
    }finally{
      globalThis.performance=clock;
      if(scheduler===undefined)delete globalThis.scheduler;
      else globalThis.scheduler=scheduler;
    }
    const silentFirst=await check(create,{},{sample:0});
    const flatFirst=await check(create,{},{dc:[.1]});
    assert.equal(flatFirst.ready,false,'Constant exploration offset is not a score');
    assert.equal(flatFirst.orchestraStarts,0);
    assert(flatFirst.synthStarts>0);
    assert.deepEqual(await check(create,{numberOfChannels:2,dc:[.25,-.25],samples:[.25,-.15]}),
      {ready:true,orchestraStarts:2,synthStarts:0},'A varying channel is sufficient');
    assert.equal(silentFirst.ready,false,'Silent exploration must also trigger fallback');
    assert.equal(silentFirst.orchestraStarts,0);
    assert(silentFirst.synthStarts>0);
    assert.deepEqual(await check(create,{}),{ready:true,orchestraStarts:2,synthStarts:0});
    assert.deepEqual(await check(create,{numberOfChannels:2,samples:[0,.2]}),
      {ready:true,orchestraStarts:2,synthStarts:0});
  }finally{globalThis.fetch=originalFetch;console.warn=originalWarn;}
})().catch(err=>{console.error(err);process.exitCode=1;});
