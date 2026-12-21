'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const hz of [30,60,144])for(const timer of ['stagger','recovery'])for(const tail of [0,.001]){
  test('A withdrawing goblin respects '+timer+' at '+hz+' Hz with '+tail+' s free',()=>{
    const g=fresh();
    const m=g.mobs.find(a=>a.key==='goblin');
    g.mobs=[m];
    const dt=1/hz;
    Object.assign(g.p,{x:m.x,y:m.y-20});
    Object.assign(m,{mode:'chase',yaw:0,phase:0,travelled:0,y:m.sy+1,cd:2,
      stagger:dt,recovery:dt,[timer]:2*dt-tail});
    const y=m.y;
    g.enemyStep(m,dt);
    assert.equal(m.mode,'return');
    assert.equal(m.travelled,0);
    g.enemyStep(m,dt);
    assert.ok(Math.abs(y-m.y-1.55*tail)<1e-9);
    assert.equal(m.walking,tail>0);
    assert.ok(Math.abs(m.cd-(2-2*dt))<1e-9);
    g.enemyStep(m,dt);
    assert.ok(Math.abs(m.travelled-1.55*(dt+tail))<1e-9);
    assert.ok(m.moveForward>0);
  });
}
