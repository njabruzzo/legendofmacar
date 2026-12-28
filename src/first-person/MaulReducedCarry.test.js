'use strict';
const assert=require('node:assert/strict');
const maul=require('./Maul');
// Conservative projected arm capsule proxy for the independently measured
// 480x270 inset combat placement. This is NOT the raster release gate.
const placement=[40.75,-28.875,398.5,298.875];
const targets=[135,151,167].flatMap(y=>[216,240,264].map(x=>[
  (x-placement[0])*1280/placement[2],(y-placement[1])*960/placement[3]]));
const radius=16*1280/placement[2];
function distanceToSegment(a,b,x,y){
  const dx=b[0]-a[0],dy=b[1]-a[1];
  const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));
  return Math.hypot(a[0]+dx*t-x,a[1]+dy*t-y);
}
let samples=0;
for(let i=0;i<=114;i++){
  const remaining=Math.max(0,maul.timing.duration-i*.005);
  const rig=maul.pose({quiet:true,remaining,time:i*.005});
  for(let h=0;h<2;h++){
    const p=rig.grips[h],arm=maul.forearm(p,h===0);
    const shoulder=[h===0?450:1240,1080],elbow=[arm.elbow.x,arm.elbow.y],wrist=[p.x,p.y];
    for(const [x,y] of targets){
      assert(distanceToSegment(shoulder,elbow,x,y)>=radius+90,'upper arm crosses sightline');
      assert(distanceToSegment(elbow,wrist,x,y)>=radius+70,'forearm crosses sightline');
      assert(Math.hypot(wrist[0]-x,wrist[1]-y)>=radius+44,'grip crosses sightline');
      samples++;
    }
  }
}
assert.equal(samples,2070);
// The reduced-motion swing starts and ends at the visible carry position.
const idle=maul.pose({quiet:true}),start=maul.pose({quiet:true,remaining:maul.timing.duration});
assert.equal(idle.x,start.x);assert.equal(idle.y,start.y);
assert.deepEqual(idle.grips,start.grips);
// Full guard retains the previous guard location; all intermediate poses
// remain reachable by the fixed-length arm solver and rigid shaft.
for(const rite of [0,1])for(const blocking of [0,.25,.5,.75,1]){
  for(let i=0;i<=114;i++){
    const rig=maul.pose({quiet:true,rite,blocking,remaining:Math.max(0,maul.timing.duration-i*.005)});
    for(let h=0;h<2;h++){
      const p=rig.grips[h],arm=maul.forearm(p,h===0);
      assert(Number.isFinite(arm.elbow.z),'projected fallback');
      assert(arm.length>0);
      assert(Math.abs(Math.hypot(p.x-rig.x,p.y-rig.y)-(h?100:215))<1e-8);
    }
  }
}
assert.equal(maul.pose({quiet:true,blocking:1}).y,620);
console.log('Reduced carry: 2070 projected arm/target pairs clear; rigid grip and reach checks passed');
