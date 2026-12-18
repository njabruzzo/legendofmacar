'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

// A slam following a sweep is already far enough apart at the 120 ms
// warning boundary. Two sweeps must wait for the full 320 ms impact gap.
for(const [key,gap,attack] of [['orc',.12,'Slam'],['goblin',.32,'Sweep']]){
  for(const hz of [25,50,75,100,125,150,175,200,225])for(const offset of [-.0001,0,.0001]){
    test(attack+' after Sweep, '+gap+' s boundary at '+hz+' Hz, offset '+offset,()=>{
      const g=fresh(),[first,next]=g.mobs.filter(m=>m.key==='goblin');
      g.mobs=[first,next];
      Object.assign(g.p,{x:(first.x+next.x)/2,y:first.y});
      g.alert(first.ix);
      Object.assign(first,{yaw:-Math.PI/2,cd:0});
      Object.assign(next,{key,yaw:Math.PI/2,cd:gap+offset});
      g.enemyStep(first,1/hz);
      assert.equal(first.attack,'Sweep');
      const frames=Math.round(hz*gap);
      for(let i=1;i<frames;i++){
        g.enemyStep(first,1/hz);
        g.enemyStep(next,1/hz);
      }
      assert.equal(next.wind,0);
      const dt=1/hz+offset;
      g.enemyStep(first,dt);
      g.enemyStep(next,dt);
      if(offset<0)assert.equal(next.wind,0);
      else assert.equal(next.attack,attack);
    });
  }
}
