'use strict';
const assert=require('node:assert/strict');
const {signal}=require('./Score');

// The panner is shared by all nine partials of a three-tap signal.
// Disconnect it only after every voice ends; repeated signals must not
// leave silent panners permanently attached to the output bus.
function fixture(spatial){
  const bus={},oscillators=[],panners=[],outputs=[];
  const param=()=>({setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
  const ctx={currentTime:2,
    createGain(){return {gain:param(),disconnect(){},connect(dest){outputs.push(dest);return dest;}};},
    createOscillator(){
      const o={frequency:param(),disconnect(){},connect(dest){return dest;},start(){},stop(){}};
      oscillators.push(o);return o;
    }
  };
  if(spatial)ctx.createStereoPanner=()=>{
    const pan={pan:{value:0},disconnections:0,connect(dest){assert.equal(dest,bus);},
      disconnect(){this.disconnections++;}};
    panners.push(pan);return pan;
  };
  return {ctx,bus,oscillators,panners,outputs};
}
const f=fixture(true);
for(const direction of [-.7,.8]){
  const start=f.oscillators.length;
  signal(f.ctx,f.bus,0,direction,.6);
  const group=f.oscillators.slice(start),pan=f.panners.at(-1);
  assert.equal(group.length,9);
  assert.equal(pan.pan.value,direction);
  assert.equal(pan.disconnections,0);
  assert(f.outputs.slice(start).every(dest=>dest===pan));
  // Callback order is intentionally reversed.
  for(const o of group.slice(1).reverse()){
    assert.equal(typeof o.onended,'function');
    o.onended();assert.equal(pan.disconnections,0);
  }
  group[0].onended();assert.equal(pan.disconnections,1);
}
const mono=fixture(false);
signal(mono.ctx,mono.bus,0,0);
assert.equal(mono.oscillators.length,9);
assert(mono.outputs.every(dest=>dest===mono.bus));
const answer=fixture(true);
signal(answer.ctx,answer.bus,1,0,1,true);
assert.equal(answer.oscillators.length,4);
assert.equal(answer.panners.length,0);
console.log('Directional signals release shared audio nodes; mono and reunion cues preserved.');
