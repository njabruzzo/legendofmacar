'use strict';
const assert=require('node:assert/strict');
const {create}=require('./Score');
async function run(){
  const tracks=['deep-oath','iron-host'];
  // Exercise the actual player with unequal decoded durations, as can occur
  // after MP3 padding is trimmed. No network or real audio device required.
  globalThis.MACAR_TRACKS=Object.fromEntries(tracks.map(k=>[k,'AA==']));
  const sampleRate=1000;
  const buffers=[63.98,64.02].map(duration=>{
    const data=new Float32Array(Math.round(duration*sampleRate));
    data[0]=.2;data[63979]=-.1;
    if(data.length>64000)data[63999]=.4;
    return {duration,length:data.length,numberOfChannels:1,sampleRate,getChannelData:()=>data};
  });
  const sources=[];
  let next=0;
  const ctx={currentTime:7,async decodeAudioData(){return buffers[next++];},
    createBufferSource(){
      const node={connect(dest){return dest;},start(t){this.started=t;}};
      sources.push(node);return node;
    },
    createGain(){return {gain:{setTargetAtTime(){}},connect(){}};}
  };
  const score=create(ctx,{});
  assert(await score.ready);
  assert.equal(sources.length,2);
  assert.equal(sources[0].started,sources[1].started);
  for(const source of sources){
    assert(source.loop);
    assert.equal(source.loopEnd,63.98,'Both arrangements must wrap on the same beat');
    const samples=source.buffer.getChannelData(0);
    assert.ok(Math.abs(samples[0]-samples[63979])<1e-6,'Smooth the shared loop seam');
    assert.equal(samples[32000],0,'Preserve the middle of the recording');
  }
  assert.equal(buffers[1].getChannelData(0)[63999],Math.fround(.4),'Do not modify unused padding');
  for(let i=0;i<100;i++){ctx.currentTime+=1;score.update(i%2?'battle':'halls');}
  assert.equal(sources.length,2,'Scene changes do not restart either track');
  delete globalThis.MACAR_TRACKS;
  console.log('Shared orchestral loop and seam passed');
}
run().catch(err=>{console.error(err);process.exitCode=1;});
