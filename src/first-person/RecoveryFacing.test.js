'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {angle}=require('./Underworld');

for(const hz of [30,60,144])for(const cd of [0,1])for(const tail of [0,.001]){
  test('Orc facing respects stagger at '+hz+' Hz, cooldown '+cd+', free seconds '+tail,()=>{
    const g=fresh();
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const [orc]=g.mobs;
    const dt=1/hz;
    // The last .02 radian must still be turned before locking the Slam.
    const yaw=Math.PI-.02;
    Object.assign(orc,{x:g.p.x,y:g.p.y-1.3,mode:'chase',yaw,cd,
      recovery:dt/2,stagger:dt-tail});
    g.enemyStep(orc,dt);
    assert.ok(Math.abs(angle(orc.yaw-yaw)-7*tail)<1e-9);
    assert.ok(!orc.wind);
    g.enemyStep(orc,dt);
    assert.ok(Math.abs(angle(orc.yaw-Math.PI))<1e-9);
    if(cd===0)assert.equal(orc.wind,.91);
    else assert.ok(!orc.wind);
  });
}
