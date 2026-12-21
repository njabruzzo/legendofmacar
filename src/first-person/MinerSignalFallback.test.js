'use strict';
const assert=require('node:assert/strict');
const {signal}=require('./Score');

// A miner's three taps are a progression cue, not just a stereo effect.
// Losing optional panning must not silence them or disconnect the mixer.
for(const fault of ['allocation','pan-value','connection','disconnect','none']){
  const bus={disconnect(){throw Error('shared mixer disconnected');}};
  const routes=[],starts=[],stops=[],voices=[];
  let cleanup=0;
  const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
  const pan={
    pan:{set value(v){if(fault==='pan-value')throw Error('pan rejected');}},
    connect(dest){assert.equal(dest,bus);if(fault==='connection'||fault==='disconnect')throw Error('connection rejected');},
    disconnect(){cleanup++;if(fault==='disconnect')throw Error('disconnect rejected');}
  };
  const ctx={currentTime:2,
    createStereoPanner(){if(fault==='allocation')throw Error('panner unavailable');return pan;},
    createGain(){return {gain:param,connect(dest){routes.push(dest);return dest;},disconnect(){}};},
    createOscillator(){
      const o={frequency:param,connect(dest){return dest;},start(t){starts.push(t);},
        stop(t){stops.push(t);},disconnect(){}};
      voices.push(o);return o;
    }
  };
  assert.doesNotThrow(()=>signal(ctx,bus,0,-.6,.5),fault);
  assert.equal(voices.length,9);
  assert.equal(routes.length,9);
  assert(routes.every(route=>route===(fault==='none'?pan:bus)));
  for(let i=0;i<9;i++)assert(Math.abs(starts[i]-(2.015+[0,.165,.61][Math.floor(i/3)]))<1e-9);
  assert(stops.every((t,i)=>t>starts[i]));
  assert.equal(cleanup,fault==='allocation'||fault==='none'?0:1);
  for(const o of voices.reverse())o.onended();
  assert.equal(cleanup,fault==='allocation'?0:1);
}
console.log('Miner signals survive optional stereo failures without losing cadence.');
