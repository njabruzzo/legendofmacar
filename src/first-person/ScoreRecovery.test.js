'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {create,synth}=require('./Score');

function fixture(){
  const gains=[],starts=[];
  function node(){
    const param={setTargetAtTime(value){this.value=value;},setValueAtTime(){},
      linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
    return {gain:param,frequency:param,delayTime:{},detune:{},connect(dest){return dest;},
      start(t){starts.push(t);},stop(){},setPeriodicWave(){}};
  }
  const ctx={currentTime:0,createGain(){const n=node();gains.push(n.gain);return n;},
    createBufferSource:node,createOscillator:node,createDelay:node,createBiquadFilter:node,
    createPeriodicWave:()=>({}),async decodeAudioData(){
      const data=new Float32Array(64);data[1]=.2;
      return {duration:64,length:64,sampleRate:1,numberOfChannels:1,getChannelData:()=>data};
    }};
  return {ctx,gains,starts};
}

test('Leaving battle after a partial fade restores the exploration loop without a restart',async t=>{
  const previous=globalThis.MACAR_TRACKS;
  globalThis.MACAR_TRACKS={'deep-oath':'AA==','iron-host':'AA=='};
  t.after(()=>{
    if(previous===undefined)delete globalThis.MACAR_TRACKS;
    else globalThis.MACAR_TRACKS=previous;
  });
  const {ctx,gains,starts}=fixture();
  const warning=t.mock.method(console,'warn',()=>{});
  const score=create(ctx,{});
  assert.equal(await score.ready,true);
  const [halls,battle]=gains;
  const original=halls.value;
  assert(original>0);
  t.mock.method(battle,'setTargetAtTime',()=>{throw Error('Device interrupted');},{times:1});
  score.update('battle');
  assert.equal(halls.value,original,'Keep exploration audible until the incoming battle ramp succeeds');
  assert.equal(battle.value,0);
  score.update('halls');
  assert.equal(halls.value,original);
  assert.equal(battle.value,0);
  assert.equal(starts.length,2);
  assert.equal(warning.mock.callCount(),1);
});

test('Synth retries an interrupted transition on the next update in the same scene',t=>{
  const {ctx,gains}=fixture();
  const score=synth(ctx,{});
  score.update('halls');
  const [,rhythm,horn]=gains;
  t.mock.method(horn,'setTargetAtTime',()=>{throw Error('Device interrupted');},{times:1});
  assert.throws(()=>score.update('boss'),/Device interrupted/);
  assert.equal(rhythm.value,1);
  assert.equal(horn.value,0);
  score.update('boss');
  assert.equal(horn.value,1);
});

// A failed incoming ramp must not silence the currently audible loop.
for(const [from,to] of [['halls','battle'],['battle','halls']]){
  for(const fault of ['incoming','outgoing']){
    test('Recorded '+from+' to '+to+' survives a failed '+fault+' ramp',async t=>{
      const previous=globalThis.MACAR_TRACKS;
      globalThis.MACAR_TRACKS={'deep-oath':'AA==','iron-host':'AA=='};
      t.after(()=>{
        if(previous===undefined)delete globalThis.MACAR_TRACKS;
        else globalThis.MACAR_TRACKS=previous;
      });
      const {ctx,gains,starts}=fixture();
      const warning=t.mock.method(console,'warn',()=>{});
      const score=create(ctx,{});
      score.update(from);
      assert.equal(await score.ready,true);
      const incoming=gains[to==='halls'?0:1],outgoing=gains[from==='halls'?0:1];
      const original=outgoing.value;
      assert(original>0);
      assert.equal(incoming.value,0);
      t.mock.method(fault==='incoming'?incoming:outgoing,'setTargetAtTime',()=>{throw Error('Device interrupted');},{times:1});
      score.update(to);
      assert.equal(outgoing.value,original,'Do not silence the outgoing arrangement after a failed ramp');
      assert.equal(incoming.value,fault==='incoming'?0:original,'Incoming ramp takes priority');
      score.update(to);
      assert.equal(outgoing.value,0);
      assert.equal(incoming.value,original);
      assert.equal(starts.length,2,'Never restart the synchronized recordings');
      assert.equal(warning.mock.callCount(),1);
    });
  }
}

test('Closing during decode prevents late orchestral and fallback starts',async t=>{
  const previous=globalThis.MACAR_TRACKS;
  globalThis.MACAR_TRACKS={'deep-oath':'AA==','iron-host':'AA=='};
  t.after(()=>{
    if(previous===undefined)delete globalThis.MACAR_TRACKS;
    else globalThis.MACAR_TRACKS=previous;
  });
  for(const fail of [false,true]){
    const {ctx,gains,starts}=fixture(),decode=ctx.decodeAudioData;
    ctx.state='running';
    const pending=t.mock.method(ctx,'decodeAudioData',async()=>{
      await new Promise(resolve=>setImmediate(resolve));
      if(fail)throw Error('Device closed');
      return decode();
    });
    const score=create(ctx,{});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(pending.mock.callCount(),2);
    ctx.state='closed';
    assert.equal(await score.ready,false);
    score.update('battle');
    assert.equal(starts.length,0);
    assert.equal(gains.length,0);
  }
});
