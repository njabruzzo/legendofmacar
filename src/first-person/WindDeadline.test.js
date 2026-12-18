'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const hz of [30,50,60,90,120,144,240])test('Enemy windups resolve on their deadline at '+hz+' Hz',()=>{
  for(const casting of [false,true])for(const extra of [0,.0001]){
    const g=fresh();
    g.mobs=[];
    g.spawn(0,[casting?'goblinShaman':'orc'],false);
    const m=g.mobs[0];
    g.alert(0);
    Object.assign(m,{mode:'chase',x:g.p.x,y:g.p.y-(casting?4:1.5),wind:.5+extra,
      aim:Math.PI,attack:casting?'Cast':'Sweep',casting,outcome:null});
    for(let i=0;i<hz/2;i++)g.tick(1/hz);
    if(extra){
      assert(m.wind>0);
      assert.equal(m.outcome,null);
      assert.equal(g.shots.length,0);
    }else{
      assert.equal(m.wind,0);
      assert(m.outcome);
      if(casting){
        assert.equal(g.shots.length,1);
        assert.equal(g.shots[0].y,m.y);
      }
    }
  }
});
