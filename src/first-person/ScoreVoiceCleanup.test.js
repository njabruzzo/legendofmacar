'use strict';
const assert=require('node:assert/strict');
const {synth,signal}=require('./Score');
function fixture(stereo){
  const voices=[],panners=[];
  const param=()=>({setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}});
  function node(){
    return {gain:param(),frequency:param(),delayTime:{},detune:{},pan:{},connections:[],disconnected:0,
      connect(dest){this.connections.push(dest);return dest;},disconnect(){this.disconnected++;},setPeriodicWave(){},start(){},stop(){}};
  }
  const ctx={currentTime:0,createGain:node,createBiquadFilter:node,createDelay:node,createPeriodicWave:()=>({}),
    createOscillator(){const n=node();voices.push(n);return n;}};
  if(stereo)ctx.createStereoPanner=()=>{const n=node();panners.push(n);return n;};
  return {ctx,voices,panners,output:node()};
}
function finish(f,voices){
  assert(voices.length>0);
  for(const voice of voices){
    const envelope=voice.connections[0];
    assert.equal(voice.disconnected,0);
    assert.equal(envelope.disconnected,0);
    assert.equal(typeof voice.onended,'function','Each finite voice owns cleanup');
    voice.onended();
    assert.equal(voice.disconnected,1);
    assert.equal(envelope.disconnected,1);
  }
  assert.equal(f.output.disconnected,0,'Never disconnect shared output');
}
for(const stereo of [false,true]){
  const f=fixture(stereo);
  synth(f.ctx,f.output).update('battle');
  finish(f,f.voices.slice());
  const before=f.voices.length;
  signal(f.ctx,f.output,1,0,1,true);
  finish(f,f.voices.slice(before));
  const taps=f.voices.length;
  signal(f.ctx,f.output,0,.4);
  const group=f.voices.slice(taps);
  assert.equal(group.length,9);
  finish(f,group.slice(0,8));
  if(stereo)assert.equal(f.panners[0].disconnected,0,'Keep pan until final tap ends');
  finish(f,group.slice(8));
  if(stereo)assert.equal(f.panners[0].disconnected,1);
}

// One failed disconnect must not strand the envelope or the shared panner.
for(const fault of ['oscillator','envelope','panner']){
  const f=fixture(true);
  signal(f.ctx,f.output,0,.4);
  const voice=f.voices[0],env=voice.connections[0],pan=f.panners[0];
  if(fault==='oscillator')voice.disconnect=()=>{throw Error('oscillator already disconnected');};
  if(fault==='envelope')env.disconnect=()=>{throw Error('envelope already disconnected');};
  if(fault==='panner')pan.disconnect=()=>{throw Error('panner already disconnected');};
  assert.doesNotThrow(()=>voice.onended(),fault);
  if(fault!=='envelope')assert.equal(env.disconnected,1);
  if(fault!=='oscillator')assert.equal(voice.disconnected,1);
  assert.equal(pan.disconnected,0);
  for(const v of f.voices.slice(1))assert.doesNotThrow(()=>v.onended());
  if(fault!=='panner')assert.equal(pan.disconnected,1,'All voices retire the shared panner');
  assert.equal(f.output.disconnected,0);
}

// An interrupted fallback voice must not leave a connected oscillator or
// envelope behind, even if allocation, connection or scheduling fails.
for(const fault of ['gain','connect','start','stop']){
  const f=fixture(true);
  const music=synth(f.ctx,f.output);
  const createOscillator=f.ctx.createOscillator,createGain=f.ctx.createGain;
  let env,stopAttempts=0;
  f.ctx.createGain=()=>{
    if(fault==='gain')throw Error('gain unavailable');
    env=createGain();return env;
  };
  f.ctx.createOscillator=()=>{
    const o=createOscillator();
    if(fault==='connect')o.connect=()=>{throw Error('connect unavailable');};
    if(fault==='start')o.start=()=>{throw Error('start unavailable');};
    if(fault==='stop')o.stop=()=>{if(++stopAttempts===1)throw Error('stop unavailable');};
    return o;
  };
  assert.throws(()=>music.update('battle'),/unavailable/);
  assert.equal(f.voices.length,1);
  assert.equal(f.voices[0].disconnected,1,fault);
  if(env)assert.equal(env.disconnected,1,fault);
  if(fault==='stop')assert.equal(stopAttempts,2,'Retry stopping a partially scheduled voice');
  assert.equal(f.output.disconnected,0);
}

// A partial knock still needs its panner until earlier notes finish.
for(const voice of [0,1])for(const index of [0,1])for(const fault of ['gain','connect','start','stop']){
  const f=fixture(true),{createOscillator,createGain}=f.ctx;
  const error=Error(fault);
  let gain,stops=0;
  f.ctx.createOscillator=()=>{
    const o=createOscillator();
    if(f.voices[index]===o){
      if(fault==='start')o.start=()=>{throw error;};
      o.stop=()=>{if(++stops===1&&fault==='stop')throw error;};
    }
    return o;
  };
  f.ctx.createGain=()=>{
    if(f.voices.length!==index+1)return createGain();
    if(fault==='gain')throw error;
    gain=createGain();
    if(fault==='connect')gain.connect=()=>{throw error;};
    return gain;
  };
  assert.throws(()=>signal(f.ctx,f.output,voice),e=>e===error);
  const failed=f.voices[index];
  assert.equal(failed.disconnected,1);
  assert.equal(failed.onended,null);
  if(gain)assert.equal(gain.disconnected,1);
  if(fault==='stop')assert.equal(stops,2);
  if(!voice){
    assert.equal(f.voices.length,9,'Attempt every harmonic despite one failure');
    assert.equal(f.panners[0].disconnected,0);
    const surviving=f.voices.filter(o=>o!==failed);
    finish(f,surviving.slice(0,-1));
    assert.equal(f.panners[0].disconnected,0);
    finish(f,surviving.slice(-1));
    assert.equal(f.panners[0].disconnected,1);
  }else{
    assert.equal(f.voices.length,3,'Attempt later reunion notes after one failure');
    finish(f,f.voices.filter(o=>o!==failed));
  }
  assert.equal(f.output.disconnected,0);
}

// All partially allocated fallback graph nodes are released on setup failure.
// Exercise every allocation (including waves) and every graph connection.
for(const kind of ['allocate','connect'])for(let fail=1;fail<=(kind==='allocate'?11:10);fail++){
  const f=fixture(false),nodes=[],error=Error('graph setup interrupted');
  let allocations=0,connections=0;
  for(const key of ['createGain','createBiquadFilter','createDelay','createPeriodicWave']){
    const original=f.ctx[key];
    f.ctx[key]=(...args)=>{
      if(++allocations===fail&&kind==='allocate')throw error;
      const node=original(...args);
      if(key!=='createPeriodicWave'){
        nodes.push(node);
        const connect=node.connect;
        node.connect=function(dest){
          if(++connections===fail&&kind==='connect')throw error;
          return connect.call(this,dest);
        };
      }
      return node;
    };
  }
  assert.throws(()=>synth(f.ctx,f.output),e=>e===error);
  for(const node of nodes)assert.equal(node.disconnected,1,kind+' '+fail);
  assert.equal(f.output.disconnected,0);
  // A fresh attempt can still schedule music on the same shared output.
  const retry=synth(f.ctx,f.output);
  retry.update('halls');
  assert(f.voices.length>0);
  assert.equal(f.output.disconnected,0);
}

// A partially scheduled beat must not shift the next beat onto its time.
for(const failure of [1,2,5,7]){
  const f=fixture(false),music=synth(f.ctx,f.output),starts=[];
  const create=f.ctx.createOscillator;
  f.ctx.createOscillator=()=>{
    const o=create();
    const index=f.voices.length;
    o.start=time=>{
      if(index===failure)throw Error('beat interrupted');
      starts.push(time);
    };
    return o;
  };
  assert.throws(()=>music.update('battle',.32),/beat interrupted/);
  const count=f.voices.length;
  music.update('battle',.32);
  assert.equal(f.voices.length,count,'Do not start the next beat early');
  const before=starts.length;
  music.update('battle',.5);
  assert(starts.length>before,'Next beat is scheduled');
  for(const time of starts.slice(before))assert(Math.abs(time-.4)<1e-9,'Keep the original pulse');
  assert.equal(f.output.disconnected,0);
}

// One transient oscillator allocation failure must preserve the other eight
// harmonics, at their original times, even when it hits the first tap.
for(const failure of [0,1,3,6,8]){
  const f=fixture(true),create=f.ctx.createOscillator,starts=[];
  let index=0;
  const error=Error('one allocation rejected');
  f.ctx.createOscillator=()=>{
    if(index++===failure)throw error;
    const o=create();
    o.start=t=>starts.push(t);
    return o;
  };
  assert.throws(()=>signal(f.ctx,f.output,0,.4),e=>e===error);
  assert.equal(index,9);
  assert.equal(starts.length,8);
  const expected=[0,0,0,.165,.165,.165,.61,.61,.61].filter((_,i)=>i!==failure);
  for(let i=0;i<expected.length;i++)assert(Math.abs(starts[i]-(.015+expected[i]))<1e-9);
  assert.equal(f.panners[0].disconnected,0);
  finish(f,f.voices);
  assert.equal(f.panners[0].disconnected,1);
}

for(const complete of [false,true])for(const voice of [1,2,3,4]){
  const f=fixture(true),create=f.ctx.createOscillator,starts=[];
  const error=Error('first harp note unavailable');
  let attempts=0;
  f.ctx.createOscillator=()=>{
    if(!attempts++)throw error;
    const o=create();
    o.start=t=>starts.push(t);
    return o;
  };
  assert.throws(()=>signal(f.ctx,f.output,voice,0,1,complete),e=>e===error);
  assert.deepEqual(starts,complete?[.08,.16,.24]:[.08,.16]);
  finish(f,f.voices);
  assert.equal(f.output.disconnected,0);
}
