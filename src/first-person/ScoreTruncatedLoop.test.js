'use strict';
const assert=require('node:assert/strict');
const {create}=require('./Score');
async function exercise(create,durationA,durationB){
  const sampleRate=1000;
  const clips=[durationA,durationB].map(duration=>{
    const data=new Float32Array(Math.round(duration*sampleRate));data[1]=.2;
    return {duration,length:data.length,sampleRate,numberOfChannels:1,getChannelData:()=>data};
  });
  const orchestral=[],notes=[];
  let index=0;
  function node(){
    const param={setValueAtTime(){},linearRampToValueAtTime(){},
      exponentialRampToValueAtTime(){},setTargetAtTime(){}};
    return {connect(dest){return dest;},disconnect(){},gain:param,frequency:param,
      delayTime:{},detune:{},setPeriodicWave(){},start(t){notes.push(t);},stop(){}};
  }
  const ctx={currentTime:2,async decodeAudioData(){return clips[index++];},
    createGain:node,createOscillator:node,createDelay:node,createBiquadFilter:node,
    createPeriodicWave:()=>({}),createBufferSource(){
      const source={...node(),start(t){this.at=t;orchestral.push(this);}};
      return source;
    }};
  const player=create(ctx,node());player.update('battle');
  const ready=await player.ready;
  return {ready,orchestral,notes};
}
(async()=>{
  const originalFetch=globalThis.fetch,originalWarn=console.warn;
  globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)});
  console.warn=()=>{};
  try{
    for(const [a,b] of [[64,.5],[30,64],[62.99,64],[64,62.99]]){
      const result=await exercise(create,a,b);
      assert.equal(result.ready,false,'Truncated arrangement should select fallback');
      assert.equal(result.orchestral.length,0,'Do not start either shortened track');
      assert(result.notes.length>0,'Fallback must schedule music');
    }
    for(const [a,b] of [[63,64],[64,63.98],[64.02,64.01],[64,64]]){
      const result=await exercise(create,a,b);
      assert.equal(result.ready,true,'Near-complete arrangements should play');
      assert.equal(result.orchestral.length,2);
      assert.equal(result.orchestral[0].at,result.orchestral[1].at);
      assert(result.orchestral.every(s=>s.loopEnd===Math.min(64,a,b)));
      assert.equal(result.notes.length,0);
    }
  }finally{globalThis.fetch=originalFetch;console.warn=originalWarn;}
  console.log('Truncated orchestral track fallback and valid shared loops passed');
})().catch(err=>{console.error(err);process.exitCode=1;});
