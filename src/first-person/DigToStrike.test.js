'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {pose,timing}=require('./Maul');

for(const quiet of [false,true])for(const casting of [false,true]){
  test('Interrupting queued scoops keeps both grips and contact timing, rune='+casting+', quiet='+quiet,()=>{
    const g=fresh();
    g.s.party[3].up=true;
    g.timers.dig=timing.dig*2.64;
    const rig=()=>pose({remaining:g.timers.swing,digging:g.timers.dig,
      interruptedDig:g.interruptedDig,casting:g.swingKind==='rune',quiet});
    const start=rig();
    if(casting)g.strike(3);
    else g.strike();
    assert.equal(g.timers.dig,0);
    assert.deepEqual(rig().head,start.head);
    assert.deepEqual(rig().grips,start.grips);
    for(let n=1;n<=20;n++){
      g.tick(.01,{});
      if(n>=12)assert.deepEqual(rig(),pose({remaining:g.timers.swing,casting,quiet}));
    }
    if(!casting)assert(Math.abs(g.timers.swing-(timing.duration-timing.contact))<1e-8);
  });
}
