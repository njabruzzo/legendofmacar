'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const hz of [30,50,60,90,120,144,240])test('A point-blank spell can land before lethal poison at '+hz+' Hz',()=>{
  for(const contact of [.018,.019,.020]){
    const g=fresh();
    g.mobs=[];
    g.spawn(0,['goblinShaman'],false);
    const m=g.mobs[0];
    g.alert(0);
    // Release at 1 ms, just beyond the .61 m player collision boundary.
    Object.assign(m,{mode:'chase',x:g.p.x,y:g.p.y-.52-5.5*(contact-.001),
      wind:.001,aim:Math.PI,attack:'Cast',casting:true});
    g.s.party[0].hp=1;
    g.timers.poison=.019;
    g.roll=()=>20;
    g.dice=()=>6;
    for(let i=0;i<hz*.05&&!g.s.dead;i++)g.tick(Math.min(.02,1/hz));
    assert(g.s.dead);
    assert.equal(!!g.fx.boltImpact,contact<.019);
    assert.equal(!!g.fx.poisonDamage,contact>=.019);
  }
});
