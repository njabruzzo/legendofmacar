'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const key of ['drow','firegiant'])for(const hz of [30,60,144])for(const tail of [0,.001]){
  test(key+' retreat after recovery at '+hz+' Hz, free seconds='+tail,()=>{
    const g=fresh();
    g.mobs=[];
    g.spawn(0,[key],false);
    const [m]=g.mobs;
    const dt=1/hz;
    Object.assign(m,{x:g.p.x,y:g.p.y-(key==='drow'?3:1.4),yaw:Math.PI,
      mode:'chase',cd:2,travelled:0,recovery:dt-tail,stagger:dt/2});
    const {x,y}=m;
    g.enemyStep(m,dt);
    assert.ok(Math.abs(m.y-y+1.65*tail)<1e-9);
    assert.equal(m.x,x);
    assert.ok(Math.abs(m.travelled-1.65*tail)<1e-9);
    assert.equal(m.walking,tail>0);
    assert.ok(Math.abs(m.cd-(2-dt))<1e-9);
    g.enemyStep(m,dt);
    assert.ok(m.moveForward<0);
    assert.ok(Math.abs(m.y-y+1.65*(dt+tail))<1e-9);
  });
}
