'use strict';
const assert=require('node:assert/strict');
require('./SkinWolf');
require('./Creatures');
const {draw}=MacarCreatures;
const wolf={key:'wolf',x:0,y:0,size:1.49};
const base=draw(wolf,0,0,false,0).data.slice();
const size=1.49;
for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
  const m={key:'warg',x:2,y:3,size,duration:.52,strikeDistance:2.1};
  const data=draw(m,0,0,false,yaw).data;
  assert.equal(data.length-base.length,22*24,'Two 11-triangle halves share the pelt batch');
  const point=i=>data.subarray(base.length+i*8,base.length+i*8+3);
  const span=(a,b)=>Math.hypot(...point(a).map((v,j)=>v-point(b)[j]));
  function pose(progress,quiet=false){
    m.wind=m.duration*(1-progress);
    m.recovery=progress===1?.46:0;
    assert.equal(draw(m,0,0,quiet,yaw).data,data);
    assert(data.every(Number.isFinite));
    // Upper and lower centre of the near lip. The canine tips move
    // rigidly with the skull even as the jaw rotates underneath.
    assert(Math.abs(span(18,22)-.111)<.003);
    assert(Math.abs(span(51,56)-.111)<.003);
    return span(0,4);
  }
  const closed=pose(0);
  assert(pose(.6)>closed+.10);
  assert(pose(.88)>closed+.04);
  assert(Math.abs(pose(1)-closed)<.002,'Snap shut at contact');
  assert(Math.abs(pose(.6,true)-closed)<.002,'Quiet mode holds the resting jaw');
  assert(!Object.keys(m).includes('muzzle'));
}
assert.deepEqual(draw(wolf,0,0,false,0).data,base,'Unmodified shared wolf skin');
assert.equal(draw({...wolf,key:'hellHound'},0,0,false,0).data.length,base.length);
