'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const hz of [30,60,144])for(const timer of ['stagger','recovery'])for(const tail of [0,.001]){
  test('Restored sidestep respects '+timer+' at '+hz+' Hz, free seconds='+tail,()=>{
    const seed=fresh();
    seed.spawn(0,['orc'],false);
    const dt=1/hz;
    Object.assign(seed.floor.foes[0][0],{x:seed.p.x,y:seed.p.y-1.6,mode:'chase',
      yaw:Math.PI,hits:1,cd:2,resetStep:.41,recovery:dt/2,stagger:dt/2,[timer]:dt-tail});
    const g=new Expedition(book,JSON.parse(JSON.stringify(seed.s)),()=>.5);
    const m=g.floor.foes[0][0];
    const {x,y}=m;
    g.enemyStep(m,dt);
    assert.ok(Math.abs(.41-m.resetStep-tail)<1e-9);
    assert.ok(Math.abs(x-m.x-1.14*tail)<1e-9);
    assert.ok(Math.abs(y-m.y-.7*tail)<1e-9);
    assert.equal(m.walking,tail>0);
  });
}

for(const hz of [30,60,144])for(const resetStep of [0,.41]){
  test('Pursuit after recovery uses only the free millisecond at '+hz+' Hz, reset='+resetStep,()=>{
    const g=fresh();
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const [orc]=g.mobs;
    const dt=1/hz;
    Object.assign(orc,{x:g.p.x,y:g.p.y-4,mode:'chase',yaw:Math.PI,
      cd:2,resetStep,recovery:dt-.001});
    const {x,y}=orc;
    g.enemyStep(orc,dt);
    assert.ok(Math.abs(Math.hypot(orc.x-x,orc.y-y)-.00188)<1e-9);
    assert.equal(orc.resetStep,0);
    assert.ok(Math.abs(orc.cd-(2-dt))<1e-9);
  });
}
