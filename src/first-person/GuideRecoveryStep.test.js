'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {bearing,dist}=require('./Underworld');

for(const hz of [30,60,144])for(const tail of [0,.001]){
  test('Pordum finishes his blow before guiding at '+hz+' Hz with '+tail+' free seconds',()=>{
    const g=fresh();
    g.s.party[1].up=true;
    g.s.scout=1;
    g.guidance();
    g.scoutStep(0);
    const a=g.scout,dt=1/hz;
    Object.assign(a,{ally:1,contact:{x:a.x,y:a.y-1},recovery:dt-tail,aim:0,yaw:0,travelled:0});
    g.scoutStep(dt);
    assert.ok(Math.abs(g.scout.travelled-4.45*tail)<1e-9);
    assert.ok(Math.abs(g.scout.yaw+5*tail)<1e-9);
    assert.equal(g.scout.walking,tail>0);
    g.scoutStep(dt);
    assert.ok(Math.abs(g.scout.travelled-4.45*(dt+tail))<1e-9);
  });
}

for(const hz of [30,60,144])for(const tail of [0,.001]){
  test('Changing guide respects the finishing blow at '+hz+' Hz with '+tail+' free seconds',()=>{
    const g=fresh();
    g.s.party[1].up=g.s.party[2].up=true;
    g.s.scout=1;
    g.guidance();
    g.scoutStep(0);
    const a=g.scout,dt=1/hz;
    Object.assign(a,{ally:1,contact:{x:a.x,y:a.y-1},recovery:dt-tail,travelled:0});
    g.chooseScout(2);
    assert.equal(g.company.find(o=>o.ally===1),a);
    const from={x:a.x,y:a.y};
    assert(dist(a,a.slot)>.5);
    a.yaw=a.aim=bearing(a,a.slot);
    g.scoutStep(dt);
    assert.ok(Math.abs(dist(a,from)-5.1*tail)<1e-9);
    assert.equal(a.walking,tail>0);
    assert.equal(a.recovery,0);
    assert.equal(a.contact,null);
    g.scoutStep(dt);
    assert.ok(Math.abs(a.travelled-5.1*(dt+tail))<1e-9);
  });
}
