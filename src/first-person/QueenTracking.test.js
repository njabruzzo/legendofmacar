'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const yaw of [0,Math.PI/2]){
  test('Track the Spider Queen through a close approach from '+(yaw?'west':'south'),()=>{
    const g=fresh();
    for(const n of [2,3]){g.floor.lever=true;g.travel(n);}
    const queen=g.mobs.find(m=>m.key==='spiderQueen');
    g.s.ix=queen.ix;
    const floor=g.world.floorAt(queen.x,queen.y);
    Object.assign(g.p,{yaw,pitch:0});
    function stand(d){
      g.p.x=queen.x-d*Math.sin(yaw);
      g.p.y=queen.y+d*Math.cos(yaw);
      assert(g.world.free(g.p.x,g.p.y));
    }
    stand(4.5);
    g.command('lock');
    assert.equal(g.locked,queen);
    for(const [distance,low,high] of [[4.5,1,1.1],[2.25,1.19,1.3],[.66,1.32,1.42]]){
      stand(distance);
      for(let i=0;i<40;i++)g.track(.02);
      const sightHeight=g.eyeZ-floor+distance*Math.tan(g.p.pitch);
      assert(sightHeight>=low&&sightHeight<=high,'Height '+sightHeight+' at '+distance);
      assert.equal(g.aim(14),queen);
    }
    g.command('lock');
    const pitch=g.p.pitch;
    stand(2.25);
    g.track(.02);
    assert.equal(g.p.pitch,pitch,'Free look stays independent of the pose');
  });
}
