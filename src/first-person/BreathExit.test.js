'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const [x,side] of [[29,1],[34.5,-1]]){
  test('Dragon escape points away from the pillar at x='+x+', touch='+coarse,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    g.rng=()=>.5;
    for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=3;
    const y=4;
    Object.assign(g.p,{x,y,yaw:Math.atan2(g.dragon.x-x,y-g.dragon.y)});
    g.guidance();
    g.tick(.02);
    frame(75);
    assert.ok(g.breathDanger);
    const hint=()=>elements.hint.textContent||elements.hint.innerHTML;
    assert.ok(hint().includes(side>0?'Sidestep →':'Sidestep ←'),hint());
    const yaw=g.p.yaw;
    g.p.yaw=yaw+Math.PI/2;
    frame(8);
    assert.ok(hint().includes(side>0?'Move forward ↑':'Move back ↓'),hint());
    g.p.yaw=yaw;
    const hp=g.s.party[0].hp;
    for(let i=0;i<70&&g.dragonBreath;i++)g.tick(.02,i<38?{}:{side});
    assert.ok(g.dragonImpact);
    assert.equal(g.s.party[0].hp,hp);
  });
}

test('Stationary dragon warnings reuse clearance until Macar moves or turns',async()=>{
  const {game:g,frame}=await boot();
  for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=3;
  Object.assign(g.p,{x:32,y:5,yaw:0});
  g.alert(3);
  g.tick=()=>{};
  let checks=0;
  const clear=g.world.clear;
  g.world.clear=(a,b,r)=>{
    if(a===g.p&&r===.29)checks++;
    return clear(a,b,r);
  };
  frame(90);
  assert.ok(checks>0);
  const initial=checks;
  for(let i=0;i<12;i++)frame(8);
  assert.equal(checks,initial);
  g.p.yaw=Math.PI/2;
  frame(8);
  assert.ok(checks>initial);
  const turned=checks;
  g.p.x+=.2;
  frame(8);
  assert.ok(checks>turned);
});
