'use strict';
const assert=require('node:assert/strict');
const {signal}=require('./Score');

// AudioContext.currentTime advances in render quanta while the main thread
// allocates nodes. Every note of a reunion answer must use the same origin.
for(const step of [0,.002667,.011,.04])for(const voice of [1,2,3,4])for(const complete of [false,true]){
  const starts=[],stops=[],clockReads=[];
  const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
  function node(){return {frequency:param,gain:param,connect(dest){return dest;},
    start(t){starts.push(t);},stop(t){stops.push(t);},disconnect(){}};}
  let now=12;
  const ctx={get currentTime(){const at=now;now+=step;clockReads.push(at);return at;},
    createOscillator:node,createGain:node};
  signal(ctx,node(),voice,0,1,complete);
  assert.equal(starts.length,complete?4:3);
  assert.equal(clockReads.length,1,'One clock origin per answer');
  for(let i=0;i<starts.length;i++){
    assert.ok(Math.abs(starts[i]-(12+.08*i))<1e-9,'Reunion notes stay on the pulse');
    assert.ok(Math.abs(stops[i]-starts[i]-(complete&&i===3?1.58:.79))<1e-9);
  }
}
console.log('Reunion harp timing passed across advancing audio clocks.');
