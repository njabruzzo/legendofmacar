'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const hz of [30,60,144])test('Rear rank rounds the entrance prop without snapping back at '+hz+' Hz',()=>{
  const g=new Expedition(book,null,()=>.5);
  g.s.party[1].up=true;
  g.s.scout=1;
  const prop=g.area.props.find(p=>p.r===.39);
  const normal=80*Math.PI/180,heading=185*Math.PI/180;
  const x=prop.x+(prop.r+.29001)*Math.cos(normal),y=prop.y+(prop.r+.29001)*Math.sin(normal);
  const dx=Math.cos(heading),dy=Math.sin(heading);
  const back=Math.hypot(1.7,1.65)-2;
  Object.assign(g.p,{x:x-back*dx,y:y-back*dy,yaw:heading-Math.atan2(1.65,-1.7)});
  assert(g.world.free(g.p.x,g.p.y,.29));
  const a={art:global.Chambers.kin[1].key,x,y,travelled:0,destination:{x:x+2*dx,y:y+2*dy}};
  a.yaw=bearing(a,a.destination);
  assert(g.world.free(x,y,.29)&&g.world.clear(g.p,a.destination));
  assert(g.world.free(a.destination.x,a.destination.y,.46));
  g.sneak=true;
  g.company=[a];
  assert(dist(g.station(g.p.yaw,-1.7,-1.65,[]),a.destination)<1e-8);
  for(let i=0;i<hz*.6;i++){
    const prev={...a};
    g.time+=1/hz;
    g.scoutStep(1/hz);
    assert.equal(g.company[0],a);
    assert(dist(a,prev)<=5.1/hz+1e-9);
    assert(g.world.free(a.x,a.y,.29));
    if(a.walking)assert(a.moveForward>0);
  }
  assert(dist(a,a.destination)<.12);
  assert(a.travelled>1.8);
});
