'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const hz of [30,50,60,90,120,144,240])test('A bolt before the final swing frame wins, while melee wins ties at '+hz+' Hz',()=>{
  for(const impact of [.499,.5,.501]){
    const g=fresh();
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const m=g.mobs[0];
    g.alert(0);
    Object.assign(m,{mode:'chase',x:g.p.x,y:g.p.y-1.5,wind:.5,aim:Math.PI,attack:'Sweep',casting:false});
    g.shots=[{x:g.p.x,y:g.p.y-.52-5.5*impact,z:1,vx:0,vy:5.5,life:1,
      owner:{key:'goblinShaman',damage:'1d6',name:'Shaman'}}];
    g.roll=()=>20;
    g.dice=()=>6;
    g.s.party[0].hp=1;
    g.s.scout=0;
    for(let i=0;i<hz/2&&!g.s.dead;i++)g.tick(1/hz);
    assert(g.s.dead);
    assert.equal(!!g.fx.boltImpact,impact<.5);
    assert.equal(m.outcome==='hit',impact>=.5);
  }
});
