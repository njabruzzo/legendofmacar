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
