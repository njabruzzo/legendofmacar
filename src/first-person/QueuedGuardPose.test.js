'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {pose}=require('./Maul');

for(const timer of ['swing','stun','evade'])for(const forward of [0,1]){
  test('Queued maul guard follows '+timer+' expiry while moving='+!!forward,()=>{
    for(const hz of [30,60,120]){
      const g=fresh();
      g.timers[timer]=.023;
      for(let i=0;i<hz/10;i++)g.tick(1/hz,{block:true,forward});
      const expected=(.1-.023)/.12;
      assert(Math.abs(g.guardPose-expected)<1e-9,hz+' Hz guard '+g.guardPose);
      for(const quiet of [false,true]){
        const sample=blocking=>pose({blocking,quiet});
        const actual=sample(g.guardPose),target=sample(expected);
        for(let i=0;i<2;i++){
          const a=actual.grips[i],b=target.grips[i];
          assert(Math.hypot(a.x-b.x,a.y-b.y)<1e-7);
        }
      }
    }
  });
}
for(const [mode,speed] of [['walk',3.62],['sneak',1.68],['run',6.55]]){
  test('Queued block keeps '+mode+' pace until the maul is ready',()=>{
    for(const hz of [30,50,60,120,240]){
      const g=fresh(),start=g.p.y;
      g.timers.swing=.015;
      g.timers.regen=.4;
      for(let i=0;i<hz/10;i++)g.tick(1/hz,{block:true,forward:1,run:mode==='run',sneak:mode==='sneak'});
      const expected=.015*speed+.085*1.8;
      assert(Math.abs(start-g.p.y-expected)<1e-9,hz+' Hz distance '+(start-g.p.y));
      assert(Math.abs(g.p.stamina-(mode==='run'?100-.015*17:100))<1e-9);
      assert(g.guarding);
      assert(!g.running);
    }
  });
}

test('A final sprint step cannot raise Block on floating point stamina residue',()=>{
  for(const hz of [30,50,60,120,240]){
    const g=fresh(),start=g.p.y;
    g.timers.swing=.015;
    g.p.stamina=.015*17;
    for(let i=0;i<hz/10;i++)g.tick(1/hz,{block:true,forward:1,run:true});
    assert(Math.abs(start-g.p.y-(.015*6.55+.085*3.62))<1e-9);
    assert.equal(g.p.stamina,0);
    assert(!g.guarding&&!g.timers.parry);
  }
});

for(const block of [false,true])test('Sprint uses the last partial stride before exhaustion, block='+block,()=>{
  for(const hz of [30,50,60,120,240]){
    const g=fresh(),start=g.p.y;
    g.timers.swing=.015;
    g.p.stamina=.011*17;
    for(let i=0;i<hz/10;i++)g.tick(1/hz,{block,forward:1,run:true});
    assert(Math.abs(start-g.p.y-(.011*6.55+.089*3.62))<1e-9,hz+' Hz distance '+(start-g.p.y));
    assert.equal(g.p.stamina,0);
    assert(!g.running&&!g.guarding&&!g.timers.parry);
  }
});

for(const run of [false,true])for(const vigor of [0,3])test('Block rises on the first visible stamina point, sprint='+run+', vigor='+vigor,()=>{
  for(const hz of [30,50,60,90,120,144,240]){
    const g=fresh(),start=g.p.y;
    g.mobs=[];g.p.stamina=0;g.timers.regen=.137;g.s.talents.vigor=vigor;
    const open=.137+1/(20+4*vigor),guard=.2-open;
    for(let i=0;i<hz*.2-1e-8;i++)g.tick(Math.min(1/hz,.2-i/hz),{forward:1,block:true,run});
    assert.equal(g.p.stamina,1);
    assert(Math.abs(start-g.p.y-(open*3.62+guard*1.8))<1e-8);
    assert(Math.abs(g.guardPose-guard/.12)<1e-8);
    assert(Math.abs(g.timers.parry-(.27-guard))<1e-8);
  }
});

test('A fresh guard can use the last fraction of stamina',()=>{
  const g=fresh();
  g.p.stamina=.25;
  g.tick(.01,{block:true});
  assert(g.guarding&&g.timers.parry>0);
});
