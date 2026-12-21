'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('./Score');
async function verify(create,assert){
  for(const fault of ['disconnect-source','disconnect-gain','create-gain']){
    const sources=[],gains=[],voices=[];
    const param=()=>({value:0,setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
    const node=()=>({gain:param(),frequency:param(),delayTime:{},detune:{},
      connect(dest){this.connected=true;return dest;},
      disconnect(){this.connected=false;this.disconnected=true;},
      setPeriodicWave(){},start(){this.playing=true;this.started=true;},stop(){this.playing=false;this.stopped=true;}});
    let allocations=0;
    const ctx={currentTime:0,async decodeAudioData(){
      const data=new Float32Array(64);data[1]=.2;
      return {duration:64,length:64,sampleRate:1,numberOfChannels:1,getChannelData:()=>data};
    },createBufferSource(){
      const n=node(),i=sources.length;sources.push(n);
      if(i===1)n.start=()=>{throw Error('start rejected');};
      if(i===0&&fault==='disconnect-source')n.disconnect=()=>{throw Error('source already disconnected');};
      return n;
    },createGain(){
      const i=allocations++;
      if(i===1&&fault==='create-gain')throw Error('gain allocation rejected');
      const n=node();gains.push(n);
      if(i===0&&fault==='disconnect-gain')n.disconnect=()=>{throw Error('gain already disconnected');};
      return n;
    },createOscillator(){const n=node();voices.push(n);return n;},
    createBiquadFilter:node,createDelay:node,createPeriodicWave:()=>({})};
    const score=create(ctx,node());
    score.update('battle');
    assert.equal(await score.ready,false);
    assert.equal(sources.length,2);
    assert.ok(sources.every(s=>s.stopped&&!s.playing),fault+': all staged sources are stopped');
    assert.ok(sources[1].disconnected,fault+': subsequent source released');
    if(fault==='disconnect-source')assert.ok(gains[0].disconnected,'gain cleanup survives source error');
    if(fault!=='create-gain')assert.ok(gains[1].disconnected,'subsequent gain released');
    assert.ok(voices.some(v=>v.started),fault+': synthesized score starts voices');
  }
}

test('Partial orchestra cleanup continues after a device failure',async t=>{
  const previous=globalThis.MACAR_TRACKS;
  globalThis.MACAR_TRACKS={'deep-oath':'AA==','iron-host':'AA=='};
  t.after(()=>{if(previous===undefined)delete globalThis.MACAR_TRACKS;else globalThis.MACAR_TRACKS=previous;});
  await verify(create,assert);
});
