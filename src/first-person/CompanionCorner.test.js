'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

// Keep the orc alive long enough for the company to fight its way out of
// the entrance. Macar faces west and backs east past the blind corner.
for(const hz of [30,60,120]){
  const g=new Expedition(book,null,()=>.79);
  Object.assign(g.p,{x:36.8,y:63,yaw:-Math.PI/2});
  for(const member of g.s.party)member.up=true;
  g.floor.looted.push(1,2,3,4);
  g.refresh();g.s.scout=1;g.rally();
  g.mobs=[];g.spawn(0,['orc'],false);
  Object.assign(g.mobs[0],{x:33,y:63,sx:33,sy:63,mode:'idle',yaw:Math.PI/2,hp:100,max:100});
  let lostSight=false;
  function frame(input){
    // Match Play's 20 ms ceiling on simulation steps.
    for(let left=1/hz;left>1e-9;left-=.02){
      const dt=Math.min(.02,left);
      const before=g.company.map(a=>({...a}));
      g.tick(dt,input);
      assert.equal(g.company.length,4);
      for(const a of g.company){
        const prev=before.find(b=>b.art===a.art);
        assert(dist(prev,a)<=7.3*dt+1e-8,a.art+' jumped around the corner at '+hz+' Hz');
        if(a.art==='orbo'&&dist(a,g.p)>6.8&&!g.world.clear(a,g.p))lostSight=true;
      }
    }
  }
  for(let i=0;i<hz*.4;i++)frame({});
  for(const [x,y] of [[36.8,61.5],[32,61.5],[32,51],[36,51]]){
    const dest={x,y};
    for(let i=0;i<hz*4&&dist(g.p,dest)>.02;i++){
      const step=Math.min(hz/3.62,1/dist(g.p,dest));
      frame({forward:(g.p.x-x)*step,side:(g.p.y-y)*step});
    }
    assert(dist(g.p,dest)<.02);
  }
  assert(lostSight,'Orbo must actually pass behind cover during the retreat');
  for(let i=0;i<hz*3;i++)frame({});
  assert(g.company.every(a=>g.world.clear(a,g.p)&&dist(a,g.p)<=6.8),'All four brothers rejoined');
}
