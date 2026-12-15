'use strict';
const assert=require('node:assert/strict');
const {pose,timing}=require('./Maul');
for(const quiet of [false,true])for(const blocking of [false,true])for(let i=0;i<=570;i++){
  const state={remaining:i/1000,blocking,quiet,time:i/37,walk:.7,sway:.4};
  const p=pose(state),[a,b]=p.grips;
  assert.deepEqual(p,pose(state),'Pose depends on hidden render state');
  assert(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-115)<1e-9,'Grip spacing changed');
  for(const [grip,length] of [[a,215],[b,100],[p.head,390]]){
    assert(Math.abs(Math.hypot(grip.x-p.pommel.x,grip.y-p.pommel.y)-length)<1e-9);
    const cross=(grip.x-p.pommel.x)*(p.head.y-p.pommel.y)-(grip.y-p.pommel.y)*(p.head.x-p.pommel.x);
    assert(Math.abs(cross)<1e-7,'Hand detached from shaft');
  }
}
for(const elapsed of [.12,timing.contact,.28,timing.duration]){
  const a=pose({remaining:timing.duration-elapsed+1e-7});
  const b=pose({remaining:Math.max(0,timing.duration-elapsed-1e-7)});
  assert(Math.hypot(a.head.x-b.head.x,a.head.y-b.head.y)<.001,'Pose discontinuity');
}
assert.equal(pose({remaining:timing.duration}).phase,'windup');
assert.equal(pose({remaining:timing.duration-timing.contact}).phase,'contact');
assert.equal(pose({blocking:true}).phase,'guard');
assert.equal(pose({remaining:.74,casting:true}).phase,'idle');
assert.deepEqual(pose({quiet:true,time:0}),pose({quiet:true,time:400,walk:1,sway:1}));
console.log('Maul rigid grip constraints, phase continuity, deterministic sampling and reduced motion passed');
