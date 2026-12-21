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
