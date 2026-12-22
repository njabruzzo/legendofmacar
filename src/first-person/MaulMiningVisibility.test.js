'use strict';
const assert=require('node:assert/strict');
const {pose,timing}=require('./Maul');

// Excavation is a strike: show the tool at contact, then clear the view.
// The idle and guard presentation remains strike-only.
for(const quiet of [false,true])for(const rite of [false,.4,true]){
  assert.equal(pose({quiet,rite}).opacity,0);
  assert.equal(pose({quiet,rite,blocking:true}).opacity,0);
  for(const cycles of [0,1,2]){
    const contact=pose({quiet,rite,digging:timing.dig*(cycles+.64)});
    assert.equal(contact.opacity,1,'Show maul at mineral contact');
    assert.equal(contact.drop,0);
    for(let ms=1;ms<420;ms++){
      const digging=cycles*timing.dig+ms/1000;
      const rig=pose({quiet,rite,digging});
      assert(rig.opacity>0&&rig.opacity<=1,'Excavation stroke visible');
      assert(Number.isFinite(rig.drop));
      if(quiet)assert.equal(rig.drop,0);
    }
    for(const remaining of [.000001,timing.dig-.000001]){
      const edge=pose({quiet,rite,digging:cycles*timing.dig+remaining});
      if(quiet)assert(edge.opacity<1e-8);
      else assert(780-edge.drop<1e-6);
    }
  }
}
for(const quiet of [false,true])for(const casting of [false,true])
  for(const interruptedDig of [.1,.2,.3,.5]){
    const remaining=casting?timing.cast:timing.duration;
    const from=pose({quiet,digging:interruptedDig});
    const to=pose({quiet,remaining,casting,interruptedDig});
    assert(Math.abs(from.opacity-to.opacity)<1e-9,'Interrupt keeps current visibility');
    assert(Math.abs(from.drop-to.drop)<1e-7,'Interrupt keeps current height');
    for(const elapsed of [.12-1e-7,.12+1e-7]){
      const a=pose({quiet,remaining:remaining-elapsed,casting,interruptedDig});
      const b=pose({quiet,remaining:remaining-.12,casting,interruptedDig});
      // Normal motion uses binary opacity once the maul is below the
      // viewport. The continuous quantity is drop; quiet mode fades instead.
      if(quiet)assert(Math.abs(a.opacity-b.opacity)<.00001,'Visibility blends into next attack');
      assert(Math.abs(a.drop-b.drop)<.01,'Height blends into next attack');
    }
  }
console.log('Excavation visibility, stroke boundaries, strike-only idle and interruption continuity passed');
