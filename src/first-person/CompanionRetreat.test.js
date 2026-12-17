'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,angle,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

// Retreat diagonally across the entrance as Pordum strikes an approaching
// orc. Macar crosses the normal regroup threshold during the impact.
// Include a 20.001 ms frame split into a full step and a tiny remainder.
for(const [hz,remainder] of [[30,0],[60,0],[120,0],[50,.000001]]){
  const elapsed=1/hz+remainder;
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
    if(remainder)g.tick(remainder,{forward:-1,side:1});
    const a=fighter();
    const step=dist(a,before);
    assert(step<=7.3*elapsed+1e-8,'Retreat must not teleport a visible fighter at '+hz+' Hz');
    assert(Math.abs(angle(a.yaw-before.yaw))<=6*elapsed+1e-8,'No instant turn toward the new rank');
    if(dist(a,g.p)>6.8&&before.recovery>elapsed){
      assert(a.recovery>0&&a.contact&&step===0,'Hold impact until recovery finishes');
      recovering=true;
    }
    if(recovering&&step>0&&dist(a,g.p)<=6.8)rejoined=true;
  }
  assert(rejoined,'Walk back into formation after recovery at '+hz+' Hz');
}

// On the right edge of the southwest post, a sight ray clears the stone
// but the brother's body cannot pass. A failed stride must allow regroup.
{
  const g=new Expedition(book,null,()=>.79);
  Object.assign(g.p,{x:28.78,y:61.3,yaw:Math.PI});
  g.s.party[1].up=true;
  g.s.scout=1;
  g.floor.looted.push(1,2,3,4);
  g.refresh();g.rally();
  g.mobs=[];g.spawn(0,['orc'],false);
  const span=1.32,depth=3-.58,len=Math.hypot(span,depth);
  Object.assign(g.mobs[0],{x:g.p.x-3*span/len,y:g.p.y+3*depth/len,mode:'chase'});
  g.s.combat={round:0};
  const actor=g.company[0];
  Object.assign(actor,{x:g.p.x,y:68.94});
  assert(g.world.clear(g.p,actor)&&g.world.free(actor.x,actor.y,.29));
  for(let i=0;i<60;i++){
    g.time+=1/60;
    g.scoutStep(1/60);
  }
  assert(dist(g.company[0],g.p)<=6.8,'Regroup when the route only fits a sight ray');
}
