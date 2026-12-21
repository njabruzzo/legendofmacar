'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const hz of [30,60,144])test('Scout rounds the entrance prop without snapping back at '+hz+' Hz',()=>{
  const g=new Expedition(book,null,()=>.5);
  g.s.party[1].up=true;
  g.s.scout=1;
  const prop=g.area.props.find(p=>p.r===.39);
  const normal=80*Math.PI/180,heading=185*Math.PI/180;
  const x=prop.x+(prop.r+.28001)*Math.cos(normal),y=prop.y+(prop.r+.28001)*Math.sin(normal);
  const dx=Math.cos(heading),dy=Math.sin(heading);
  Object.assign(g.p,{x:x-1.65*dx,y:y-1.65*dy});
  const a=g.scout={x,y,guide:g.guide,next:1,travelled:0,destination:{x:x+2*dx,y:y+2*dy}};
  a.yaw=bearing(a,a.destination);
  assert(g.world.free(x,y,.28)&&g.world.clear(g.p,a.destination));
  assert(g.world.free(a.destination.x,a.destination.y,.46));
  g.leadStep(1/hz);
  assert(dist(a,{x,y})<=4.45/hz+1e-9);
  assert(a.walking&&a.moveForward>0&&g.world.free(a.x,a.y,.28));
});
