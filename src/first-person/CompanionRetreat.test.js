'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,angle,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

// Retreat diagonally across the entrance as Pordum strikes an approaching
// orc. Macar crosses the normal regroup threshold during the impact.
for(const hz of [30,60,120]){
  const g=new Expedition(book,null,()=>.79);
  Object.assign(g.p,{x:32,y:66.4,yaw:0});
  for(const member of g.s.party)member.up=true;
  g.s.scout=1;
  g.floor.looted.push(1,2,3,4);
  g.refresh();g.rally();
  g.mobs=[];g.spawn(0,['orc'],false);
  Object.assign(g.mobs[0],{x:34,y:62.4,sx:34,sy:62.4,mode:'idle',yaw:Math.PI});
  const fighter=()=>g.company.find(a=>a.art==='pordoom');
  let recovering=false,rejoined=false;
  for(let i=0;i<hz*1.5;i++){
    const before={...fighter()};
    g.tick(1/hz,{forward:-1,side:1});
    const a=fighter();
    const step=dist(a,before);
    assert(step<=7.3/hz+1e-8,'Retreat must not teleport a visible fighter at '+hz+' Hz');
    assert(Math.abs(angle(a.yaw-before.yaw))<=6/hz+1e-8,'No instant turn toward the new rank');
    if(dist(a,g.p)>6.8&&before.recovery>1/hz){
      assert(a.recovery>0&&a.contact&&step===0,'Hold impact until recovery finishes');
      recovering=true;
    }
    if(recovering&&step>0&&dist(a,g.p)<=6.8)rejoined=true;
  }
  assert(rejoined,'Walk back into formation after recovery at '+hz+' Hz');
}
