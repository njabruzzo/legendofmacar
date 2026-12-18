'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const parry of [false,true])for(const hz of [30,60,120,240]){
  test('Enemy cooldown starts on contact at '+hz+' Hz, parry='+parry,()=>{
    const dt=1/hz,wind=.003;
    function fight(steps){
      const g=fresh();
      g.mobs=[];g.spawn(0,['goblin'],false);g.alert(0);
      g.rng=()=>.5;
      const [m]=g.mobs;
      Object.assign(m,{x:g.p.x,y:g.p.y-1.5,sx:g.p.x,sy:g.p.y-1.5,
        aim:Math.PI,yaw:Math.PI,wind,duration:.58,attack:'Sweep',cd:0});
      for(const step of steps)g.tick(step,{block:parry});
      assert.equal(m.hits,1);
      assert.equal(m.outcome==='parry',parry);
      return m.cd;
    }
    const single=fight([dt]),split=fight([wind,dt-wind]);
    assert(Math.abs(single-split)<1e-9,single+' vs '+split);
  });
}
