'use strict';
const assert=require('node:assert/strict');
const {pose,timing,point,aimPose,forearm}=require('./Maul');
const reach=(hand,i)=>Math.hypot(((hand.x-640)*1.3-((i===0?450:1240)-640))/900,
  ((hand.y-480)*1.3-600)/900,.3);
let cases=0,limited=0;
for(const rite of [0,.5,1])for(const blocking of [0,.5,1])
for(const walk of [-1,1])for(const sway of [-1,1])
for(let step=0;step<=20;step++)for(const dx of [-90,0,180,360])
for(const dy of [-345,-100,80])for(const turn of [0,.47,.94]){
  const t=step/20,rig=pose({rite,blocking,walk,sway,time:t,digging:timing.dig*t});
  const weight=Math.max(0,Math.min(1,(rig.angle-pose({rite,blocking,walk,sway,time:t}).angle)/
    (pose({digging:timing.dig*.64}).angle-pose().angle)));
  const expected={x:rig.x+dx*weight,y:rig.y+dy*weight,angle:rig.angle+turn*weight};
  const full=[point(expected,0,-215),point(expected,0,-100)];
  const reachable=full.every((hand,i)=>reach(hand,i)<1.199);
  aimPose(rig,dx,dy,turn,weight);
  if(reachable){
    assert.equal(rig.x,expected.x);assert.equal(rig.y,expected.y);assert.equal(rig.angle,expected.angle);
  }else limited++;
  for(const [part,y] of [[rig.head,-390],[rig.grips[0],-215],[rig.grips[1],-100],[rig.pommel,0]]){
    const p=point(rig,0,y);
    assert(Math.hypot(part.x-p.x,part.y-p.y)<1e-6,'Aim must preserve the rigid shaft');
  }
  rig.grips.forEach((hand,i)=>{
    assert(reach(hand,i)<1.199,'Aim must keep the wrist inside its reachable volume');
    assert(Number.isFinite(forearm(hand,i===0).elbow.z),'No projected fallback for aimed stroke');
  });
  cases++;
}
assert(limited>0,'Exercise unreachable target correction');
console.log(cases+' rigid aimed strokes passed, '+limited+' shortened');
