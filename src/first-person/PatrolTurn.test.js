'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {angle}=require('./Underworld');

for(const hz of [30,60,120]){
  test('An idle patrol turns before walking back at '+hz+' Hz',()=>{
    const g=fresh();
    const m=g.mobs.find(m=>m.key==='goblin');
    g.mobs=[m];
    Object.assign(g.p,{x:m.x,y:m.y+12});
    Object.assign(m,{yaw:0,phase:0,travelled:0});
    const {x,y}=m;
    for(let frame=0;frame<hz*2;frame++){
      const before=m.yaw;
      g.time=frame/hz;
      g.enemyStep(m,1/hz);
      assert.equal(m.mode,'idle');
      assert(Math.abs(angle(m.yaw-before))<=4/hz+1e-8);
      if(!frame){
        assert.equal(m.x,x);
        assert.equal(m.y,y);
        assert.equal(m.travelled,0);
      }
      if(m.walking)assert(m.moveForward>=-1e-8);
    }
    assert(m.travelled>.25);
    assert(m.y>y);
  });
}

test('Damaged patrol motion resumes from the spawn phase without changing valid strides',()=>{
  const {Expedition}=require('./Underworld');
  const book=require('../campaign/maps/campaign-levels.json');
  const game=fresh(),actor=game.mobs.find(m=>m.key==='goblin');
  const original=actor.phase;
  function track(phase){
    actor.phase=phase;
    const g=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
    const m=g.mobs.find(m=>m.key==='goblin');
    g.mobs=[m];
    Object.assign(g.p,{x:m.x,y:m.y+12});
    for(let i=0;i<120;i++){
      g.time=i/60;
      g.enemyStep(m,1/60);
    }
    return [m.phase,m.travelled,m.yaw];
  }
  const reference=track(original);
  assert(reference[1]>0);
  assert.deepEqual(track(undefined),reference);
  assert.deepEqual(track({toString:null}),reference);
  for(const phase of [Number.MAX_VALUE,-Number.MAX_VALUE,2**53]){
    assert.deepEqual(track(phase),reference,'Elapsed time must advance the patrol phase');
  }
  assert.equal(track(.375)[0],.375);
});
