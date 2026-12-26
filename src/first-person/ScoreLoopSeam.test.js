'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('./Score');

// Codec seam correction must not turn bounded samples into clipping peaks.
for(const rate of [1000,2000,8000]){
  for(const direction of [-1,1]){
    for(const amplitude of [1,.75,.2]){
      test('Loop edge is bounded at '+rate+' Hz, '+direction+', '+amplitude,async t=>{
        const previous=globalThis.MACAR_TRACKS;
        globalThis.MACAR_TRACKS={'deep-oath':'AA==','iron-host':'AA=='};
        t.after(()=>{
          if(previous===undefined)delete globalThis.MACAR_TRACKS;
          else globalThis.MACAR_TRACKS=previous;
        });
        const length=64*rate,edge=Math.round(.004*rate);
        const input=new Float32Array(length);
        for(let i=0;i<length;i++)input[i]=Math.sin(i*.2)*.3;
        input[0]=-direction;input[length-1]=direction;
        for(let i=1;i<edge;i++){
          input[i]=direction*amplitude;input[length-1-i]=-input[i];
        }
        const samples=[input.slice(),input.slice()],sources=[];
        let decoded=0;
        const ctx={currentTime:7,async decodeAudioData(){
          const data=samples[decoded++];
          return {duration:64,length,sampleRate:rate,numberOfChannels:1,getChannelData:()=>data};
        },createGain(){
          return {gain:{setTargetAtTime(){}},connect(dest){return dest;}};
        },createBufferSource(){
          const source={connect(dest){return dest;},start(t){this.when=t;}};
          sources.push(source);return source;
        }};
        const player=create(ctx,{});
        assert(await player.ready,'Retain the recorded score');
        assert.equal(sources.length,2);
        assert.equal(sources[0].when,sources[1].when,'Keep both arrangements synchronized');
        for(const data of samples){
          assert(Math.abs(data[0]-data.at(-1))<1e-6,'Close the loop seam');
          for(let i=0;i<edge;i++){
            const j=length-1-i;
            assert(Math.abs(data[i])<=1&&Math.abs(data[j])<=1,'Do not introduce clipping');
            assert(Math.abs((data[i]+data[j])-(input[i]+input[j]))<1e-6,'Preserve pair sum');
          }
          assert(data.subarray(edge,length-edge).every((v,i)=>v===input[i+edge]),'Preserve the interior');
        }
      });
    }
  }
}
