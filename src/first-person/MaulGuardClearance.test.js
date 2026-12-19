'use strict';
const assert=require('node:assert/strict');
const {pose,point,forearm}=require('./Maul');
const {layout,viewports}=require('../../tools/maul-motion-review');

// Each plate edge runs from (+/-35,32) to (+/-56,.64*length) in forearm
// space. Signed distance to this line is linear, so check the corners.
// Both outlines together use up to three of the five units of clearance.
function checkPlate(rig,index,corners,label){
  const hand=rig.grips[index],arm=forearm(hand,index===0);
  const c=Math.cos(arm.angle),s=Math.sin(arm.angle),side=index===0?-1:1;
  const slope=21/(arm.length*.64-32);
  for(const [x,y] of corners){
    const corner=point(rig,x,y),dx=corner.x-hand.x,dy=corner.y-hand.y;
    const across=side*(dx*c+dy*s),along=dy*c-dx*s;
    const gap=(across-35-slope*(along-32))/Math.hypot(1,slope);
    assert(gap>5,'Full guard must leave the '+label+' clear of the bracer');
  }
}
for(const walk of [-1,0,1])for(const sway of [-1,0,1]){
  const rig=pose({blocking:1,walk,sway,time:walk*Math.PI/3});
  checkPlate(rig,1,[[-16,-17],[16,-17],[16,-5],[-16,-5]],'pommel band');
  checkPlate(rig,0,[[-113,-420],[-101,-437],[-81,-455],[109,-455],[127,-432],
    [127,-375],[107,-356],[-101,-356],[-113,-374]],'head');
}

// Sweep the ordinary guard lift on both motion-review layouts and a 4:3
// tablet in portrait. The outer circle of #reticle.guard is 24 CSS pixels.
// Rotate its centre into shaft coordinates and bound the entire steel head
// by its 240 x 99 rectangle, allowing for the widest outline.
for(const [name,w,h] of [...viewports,['tablet',768,1024]]){
  const [left,top,width]=layout(w,h,h>w),scale=width/1280;
  for(const rite of [0,1])for(const walk of [-1,1])for(const sway of [-1,1])
  for(let ms=0;ms<=120;ms++){
    const rig=pose({blocking:ms/120,rite,walk,sway,time:walk*Math.PI/3});
    const dx=(w/2-left)/scale-rig.x,dy=(h/2-top)/scale-rig.y;
    const c=Math.cos(rig.angle),s=Math.sin(rig.angle);
    const x=dx*c+dy*s,y=dy*c-dx*s;
    const gap=Math.hypot(Math.max(-113-x,0,x-127),Math.max(-455-y,0,y+356));
    assert((gap-1.5)*scale>12,name+' guard reticle obscured at '+ms+' ms');
  }
}
console.log('Guard clears both bracers and the reticle on both review layouts and tablet');
