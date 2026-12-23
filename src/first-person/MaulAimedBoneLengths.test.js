'use strict';
const assert=require('node:assert/strict');
const {pose,forearm,aimPose,timing}=require('./Maul');
const clamp=x=>Math.max(0,Math.min(1,x));
const contact=pose({digging:timing.dig*.64}),idle=pose();
const world=(point,z)=>[(point.x-640)*z/900,(point.y-480)*z/900,z];
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function check(rig){
  for(let j=0;j<2;j++){
    const hand=rig.grips[j],{elbow}=forearm(hand,j===0);
    assert(Number.isFinite(elbow.z),'Aimed stroke must keep camera-space IK');
    const joint=world(elbow,elbow.z);
    const shoulder=world({x:j===0?450:1240,y:1080},1);
    assert(Math.abs(distance(joint,shoulder)-.62)<1e-8,'Fixed upper arm');
    assert(Math.abs(distance(joint,world(hand,1.3))-.58)<1e-8,'Fixed forearm');
    assert(Math.abs(Math.hypot(hand.x-rig.pommel.x,hand.y-rig.pommel.y)-(j===0?215:100))<1e-8,'Rigid grip');
  }
}
// In addition to MaulAimedReach, verify physical bone lengths rather
// than merely remaining inside the reach volume.
for(let i=1;i<=100;i++)for(const quiet of [false,true])
for(const blocking of [0,.25,.5,1])for(const across of [-90,0,180,360])
for(const vertical of [-345,0,80]){
  const state={digging:timing.dig*i/100,quiet,blocking,walk:1,sway:1,time:1};
  const rig=pose(state),base=pose({...state,digging:0});
  const weight=clamp((rig.angle-base.angle)/(contact.angle-idle.angle));
  const turn=clamp(across/360)*-contact.angle;
  const u=contact.x-contact.head.x,v=contact.y-contact.head.y;
  aimPose(rig,across+Math.cos(turn)*u-Math.sin(turn)*v-u,
    vertical+Math.sin(turn)*u+Math.cos(turn)*v-v,turn,weight);
  check(rig);
}
// Deliberately excessive targets must shorten the adjustment, not the bones.
for(const dx of [-900,-500,500,900])for(const dy of [-900,-500,500,900])
for(const turn of [-1,0,1]){
  const rig=pose({digging:.27});
  aimPose(rig,dx,dy,turn,1);
  check(rig);
}
console.log('Aimed mining reach, fixed bone lengths and rigid grips passed');
