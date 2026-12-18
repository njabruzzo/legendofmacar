'use strict';
const assert=require('node:assert/strict');
const {create}=require('./Score');
async function verify(){
  const previous=globalThis.MACAR_TRACKS;
  globalThis.MACAR_TRACKS={'deep-oath':'AA==','iron-host':'AA=='};
  try{
    for(const fault of ['start','fade','none']){
      const sources=[],gains=[],oscillators=[];
      function node(){
        const param={value:0,setTargetAtTime(){},setValueAtTime(){},
          linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
        return {gain:param,frequency:param,detune:{},delayTime:{},
          connect(dest){this.connected=true;return dest;},
          disconnect(){this.connected=false;},setPeriodicWave(){},
          start(){this.playing=true;},stop(){this.playing=false;}};
      }
      const ctx={currentTime:0,async decodeAudioData(){
        const data=new Float32Array(64);data[1]=.2;
        return {duration:64,length:64,sampleRate:1,numberOfChannels:1,getChannelData:()=>data};
      },createBufferSource(){
        const source=node(),i=sources.length;
        source.start=function(t){if(fault==='start'&&i===1)throw Error('start rejected');this.playing=true;this.at=t;};
        sources.push(source);return source;
      },createGain(){
        const gain=node(),i=gains.length;
        gain.gain.setTargetAtTime=function(v){if(fault==='fade'&&i===1)throw Error('gain rejected');this.value=v;};
        gains.push(gain);return gain;
      },createOscillator(){const o=node();oscillators.push(o);return o;},
      createBiquadFilter:node,createDelay:node,createPeriodicWave:()=>({})};
      const score=create(ctx,node());
      score.update('battle');
      assert.equal(await score.ready,fault==='none');
      assert.equal(sources.length,2);
      if(fault==='none'){
        assert(sources.every(s=>s.playing&&s.connected));
        assert.equal(sources[0].at,sources[1].at);
        assert.equal(oscillators.length,0);
      }else{
        assert(sources.every(s=>!s.playing&&!s.connected),'Fallback must release every partially started source: '+fault);
        assert(gains.slice(0,2).every(g=>!g.connected),'Fallback must release both track gains');
        assert(oscillators.length>0,'Synthesized fallback must remain audible');
      }
    }
  }finally{if(previous===undefined)delete globalThis.MACAR_TRACKS;else globalThis.MACAR_TRACKS=previous;}
  console.log('Atomic score startup: failed start, failed fade and synchronized success passed');
}
verify().catch(err=>{console.error(err);process.exitCode=1;});
