'use strict';
const assert=require('node:assert/strict');
const {fps,frameCount,sampleState,layout,viewports}=require('../../tools/maul-motion-review');
const {pose}=require('./Maul');
assert.equal(fps,60);
assert.equal(frameCount,132);
assert.deepEqual(viewports,[['desktop',560,315],['portrait',390,844]]);
const phases=new Set();
for(let i=0;i<frameCount;i++){
  const state=sampleState(i);
  assert.deepEqual(state,sampleState(i));
  assert(state.blocking>=0&&state.blocking<=1);
  assert(state.remaining>=0&&state.remaining<=.57+1e-9);
  phases.add(pose(state).phase);
}
for(const phase of ['idle','guard','windup','release','contact','recovery'])assert(phases.has(phase),phase);
assert.deepEqual(layout(390,844,true),[-97.5,478.375,487.5,365.625]);
const [x,y,w,h]=layout(560,315,false);
assert(Math.abs(x)<.001&&Math.abs(y)<.001&&Math.abs(w-560)<.001&&Math.abs(h-420)<.001);
console.log('Matched weapon motion protocol passed');
