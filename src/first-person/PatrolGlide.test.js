'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const hz of [30,60,144])test('Returning orc rounds the entrance prop at '+hz+' Hz',()=>{
  const g=new Expedition(book,null,()=>.5);
  g.mobs=[];
  g.spawn(0,['orc'],false);
  const prop=g.area.props.find(p=>p.r===.56);
  const normal=185*Math.PI/180,heading=75*Math.PI/180;
  const x=prop.x+(prop.r+.35001)*Math.cos(normal),y=prop.y+(prop.r+.35001)*Math.sin(normal);
  const dx=Math.cos(heading),dy=Math.sin(heading);
  const home={x:x+2*dx,y:y+2*dy};
  const [orc]=g.mobs;
  Object.assign(orc,{x,y,sx:home.x,sy:home.y,mode:'return',yaw:bearing({x,y},home)});
  Object.assign(g.p,{x:32,y:69});
  assert(g.world.free(x,y,.35)&&g.world.free(home.x,home.y,.35));
  for(let i=0;i<hz*2&&orc.mode==='return';i++){
    const prev={...orc};
    g.enemyStep(orc,1/hz,{});
    assert(dist(orc,prev)<=1.55/hz+1e-9);
    assert(g.world.free(orc.x,orc.y,.35));
    if(orc.walking)assert(orc.moveForward>0);
  }
  assert(dist(orc,home)<.1);
  assert.equal(orc.mode,'idle');
});
