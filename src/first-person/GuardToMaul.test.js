'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {pose,timing}=require('./Maul');

for(const quiet of [false,true])for(const amount of [.5,1])for(const casting of [false,true]){
  test('Two-hand guard release is continuous, guard='+amount+', rune='+casting+', quiet='+quiet,()=>{
    const g=fresh();
    g.s.party[3].up=true;
    for(let i=0;i<12*amount;i++)g.tick(.01,{block:true});
    const sample=()=>pose({blocking:g.guardPose,remaining:g.timers.swing,casting:g.swingKind==='rune',quiet});
    const start=sample();
    if(casting)g.strike(3);
    else g.strike();
    assert(g.timers.swing>0);
    assert.deepEqual(sample().head,start.head);
    assert.deepEqual(sample().grips,start.grips);
    for(let i=0;i<20;i++){
      g.tick(.01,{});
      const current=sample();
      const [a,b]=current.grips;
      assert(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-115)<1e-8);
      if(i>=11)assert.deepEqual(current.head,pose({remaining:g.timers.swing,casting,quiet}).head);
    }
    if(!casting)assert(Math.abs(g.timers.swing-(timing.duration-timing.contact))<1e-8);
  });
}
