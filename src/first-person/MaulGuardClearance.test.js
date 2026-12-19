'use strict';
const assert=require('node:assert/strict');
const {pose,point,forearm}=require('./Maul');

// Check the entire brass pommel band against the outer edge of the rear
// plate. The signed distance is linear, so its minimum is at a corner.
for(const walk of [-1,0,1])for(const sway of [-1,0,1]){
  const rig=pose({blocking:1,walk,sway,time:walk*Math.PI/3});
  const hand=rig.grips[1],arm=forearm(hand,false);
  const c=Math.cos(arm.angle),s=Math.sin(arm.angle);
  // Plate edge from (35,32) to (56,.64*length) in forearm space.
  const slope=21/(arm.length*.64-32);
  for(const x of [-16,16])for(const y of [-17,-5]){
    const corner=point(rig,x,y),dx=corner.x-hand.x,dy=corner.y-hand.y;
    const across=dx*c+dy*s,along=dy*c-dx*s;
    const gap=(across-35-slope*(along-32))/Math.hypot(1,slope);
    // Allow for the 3-unit plate stroke and 2-unit band stroke.
    assert(gap>5,'Full guard must leave the pommel band clear of the bracer');
  }
}
console.log('Full guard pommel clearance passed at nine sway and bob positions');
