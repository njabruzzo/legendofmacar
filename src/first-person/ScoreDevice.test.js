'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('./Score');

test('A device failure during fallback leaves the score safe to update',async()=>{
  const saved=globalThis.MACAR_TRACKS;
  globalThis.MACAR_TRACKS={'deep-oath':'AA==','iron-host':'AA=='};
  try{
    for(const failure of ['graph','voice']){
      let available=false,starts=0;
      function node(){
        const param={setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
        return {connect(dest){return dest;},gain:param,frequency:param,detune:{},delayTime:{},
          setPeriodicWave(){},start(){starts++;},stop(){}};
      }
      const ctx={currentTime:0,async decodeAudioData(){throw Error('No decoder');},
        createGain(){if(failure==='graph')throw Error('Device unavailable');return node();},
        createOscillator(){if(!available)throw Error('No voice');return node();},
        createBiquadFilter:node,createDelay:node,createPeriodicWave:()=>({})};
      const score=create(ctx,node());
      assert.equal(await score.ready,false);
      score.update('battle');
      assert.equal(starts,0);
      available=true;ctx.currentTime=1;
      score.update('halls');
      if(failure==='voice')assert(starts>0);
    }
  }finally{
    if(saved===undefined)delete globalThis.MACAR_TRACKS;
    else globalThis.MACAR_TRACKS=saved;
  }
});

test('A failed synth graph retries on the audio clock and recovers in the current scene',async t=>{
  const saved=globalThis.MACAR_TRACKS;
  globalThis.MACAR_TRACKS={'deep-oath':'AA==','iron-host':'AA=='};
  t.after(()=>{
    if(saved===undefined)delete globalThis.MACAR_TRACKS;
    else globalThis.MACAR_TRACKS=saved;
  });
  const warning=t.mock.method(console,'warn',()=>{});
  const gains=[];
  let attempts=0,starts=0;
  function node(){
    const param={setTargetAtTime(value){this.value=value;},setValueAtTime(){},
      linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
    return {connect(dest){return dest;},gain:param,frequency:param,detune:{},delayTime:{},
      setPeriodicWave(){},start(){starts++;},stop(){}};
  }
  const ctx={currentTime:0,async decodeAudioData(){throw Error('No decoder');},
    createGain(){
      if(++attempts<=2)throw Error('Device unavailable');
      const n=node();gains.push(n.gain);return n;
    },
    createOscillator:node,createBiquadFilter:node,createDelay:node,createPeriodicWave:()=>({})};
  const score=create(ctx,node());
  score.update('halls');
  assert.equal(attempts,0,'Wait for decoding before creating a synth');
  assert.equal(await score.ready,false);
  for(const time of [0,0,.9,1,1.1,2,2.9]){
    ctx.currentTime=time;
    score.update('battle');
    assert.equal(attempts,time<1?1:2);
  }
  assert.equal(starts,0);
  assert.equal(warning.mock.callCount(),2,'Warn once for each unavailable playback path');
  ctx.currentTime=3;
  score.update('boss');
  assert(starts>0);
  assert.equal(gains[2].value,1,'Use the boss horn immediately');
  const count=attempts;
  score.update('boss');
  assert.equal(attempts,count,'Keep the recovered synth');
});
