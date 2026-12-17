'use strict';
const assert=require('node:assert/strict');
require('./SkinSpider');
require('./Creatures');
const {draw,clips}=MacarCreatures;
const size=3.4;
const small={x:0,y:0,key:'spider',size:size*clips.spiderQueen.height/clips.spider.height};
const base=draw(small,0,0,false,0).data.slice();
for(const yaw of [0,Math.PI/2,2.2,Math.PI]){
  const m={key:'spiderQueen',size,x:1,y:2,duration:.52,strikeDistance:2.2};
  const data=draw(m,0,0,false,yaw).data;
  const half=(data.length-base.length)/16;
  assert.equal(half,51*3,'51 triangles per side, no extra material batch');
  const point=i=>data.subarray(base.length+i*8,base.length+i*8+3);
  const span=(i,j)=>Math.hypot(...point(i).map((n,k)=>n-point(j)[k]));
  const hook=span(0,13);
  function pose(phase,quiet=false){
    m.wind=m.duration*(1-phase);
    m.recovery=phase===1?.46:0;
    assert.equal(draw(m,0,0,quiet,yaw).data,data);
    assert(data.every(Number.isFinite));
    assert(Math.abs(span(0,13)-hook)<.003,'Fang rotates without stretching');
    // Eye contact stays on the original mesh, independent of the bite.
    const spider={...m,key:small.key,size:small.size};
    draw(spider,0,0,quiet,yaw);
    for(const k of ['x','y','z'])assert(Math.abs(m.muzzle[k]-spider.muzzle[k])<1e-5);
    return span(13,half+14);
  }
  const closed=pose(0);
  assert(closed>0&&closed<.06);
  assert(pose(.6)>closed+.5,'Open during anticipation');
  assert(Math.abs(pose(1)-closed)<.003,'Snap shut at impact');
  assert(Math.abs(pose(.6,true)-closed)<.003,'Rest pose in reduced motion');
  m.casting=true;
  assert(Math.abs(pose(.6)-closed)<.003,'No bite on a cast');
}
assert.deepEqual(draw(small,0,0,false,0).data,base,'Brood keeps original Spider rig and colours');
