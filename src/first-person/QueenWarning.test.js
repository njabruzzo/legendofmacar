'use strict';
const assert=require('node:assert/strict');
require('./SkinSpider');
require('./Creatures');
const {draw}=MacarCreatures;

for(const yaw of [0,Math.PI/2,2.2]){
  const queen={key:'spiderQueen',size:3.4,x:1,y:2,duration:.52,strikeDistance:2.2};
  function pose(quiet,distance){
    const batch=draw(queen,0,0,quiet,yaw,distance);
    const {data,fangs}=batch;
    assert.equal(fangs.length,2);
    assert.notDeepEqual(fangs[0],fangs[1]);
    for(const {x,y,z} of fangs){
      const index=data.findIndex((v,i)=>i%8===0&&v===x&&data[i+1]===y&&data[i+2]===z);
      assert(index>=0,'Warning stays on a skinned vertex');
      assert(z<queen.muzzle.z,'Warning below the eyes');
    }
    return batch;
  }
  const batch=pose(true,2.2);
  const {revision,fangs}=batch;
  const idle=fangs.map(p=>({...p}));
  queen.wind=.26;
  assert.equal(pose(true,2.2),batch);
  assert.equal(batch.revision,revision,'Quiet warning reuses the idle mesh');
  assert.deepEqual(fangs,idle);
  assert.equal(pose(true,.85).fangs,fangs);
  assert.notDeepEqual(fangs,idle,'Closing distance updates cached positions');
  assert.equal(pose(false,2.2).fangs,fangs);
  assert.notDeepEqual(fangs,idle,'Warning follows the open bite');
  assert(!JSON.stringify(queen).includes('fangs'));
}
assert.equal(draw({key:'spider',size:1,x:0,y:0},0,0,false,0).fangs,undefined);
