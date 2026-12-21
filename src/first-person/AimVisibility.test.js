'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('Crowded aim checks cover only for contenders and the tracked foe',async()=>{
  const {game:g}=await boot();
  g.mobs=[];
  g.spawn(0,['orc','orc','orc','orc'],false);
  const [near,second,third,far]=g.mobs;
  g.mobs.forEach((m,i)=>Object.assign(m,{x:g.p.x,y:g.p.y-1-i*.5}));
  const seen=[];
  let blocked=null;
  g.world.clear=(_,m)=>{seen.push(m);return m!==blocked;};
  const check=(winner,...tested)=>{
    seen.length=0;
    assert.equal(g.maulTarget,winner);
    assert.deepEqual(seen,tested);
  };
  check(near,near);
  blocked=near;
  check(second,near,second);
  g.locked=far;
  check(far,near,second,far);
  blocked=far;
  check(near,near,far);
  g.locked=null;
  g.mobs=[far,third,second,near];
  check(near,far,third,second,near);
});
