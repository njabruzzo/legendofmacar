'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function detour(ix,hz){
  const g=new Expedition(book,null,()=>.5);
  const walkTo=point=>{
    for(let i=0;i<12*hz&&dist(g.p,point)>.13;i++){
      g.p.yaw=bearing(g.p,point);
      g.walk(1/hz,{forward:1});
    }
    assert(dist(g.p,point)<=.13);
  };
  for(const room of ix===4?[1,4]:[1,4,12])walkTo(g.world.areas[room]);
  g.command('pin',0);
  const {x,y}=g.area;
  // Walk around the northeast pier to the barrels after setting the pin.
  walkTo({x:x+5.3,y});
  walkTo({x:x+5.3,y:y-5});
  walkTo({x:x+4,y:y-5});
  assert.equal(g.floor.pin,0);
  return g;
}

for(const ix of [4,12])for(const hz of [30,60,144]){
  test('Rejoin the entrance pin after leaving the route in room '+ix+' at '+hz+' Hz',()=>{
    const g=detour(ix,hz);
    for(let i=0;i<20*hz&&g.s.ix!==0;i++){
      g.p.yaw=bearing(g.p,g.guide.towards);
      g.walk(1/hz,{forward:1});
    }
    assert.equal(g.s.ix,0,'Stalled in '+g.room.name);
    assert.equal(g.floor.pin,undefined);
    assert.equal(g.guide.goal.act,'pordoom');
  });
}

test('A blocked strafe leaves the pin alone and sustained forward pressure replans only once',()=>{
  const g=detour(4,60);
  const original=g.guide,plan=g.guidance;
  let calls=0;
  g.guidance=function(){calls++;plan.call(this);};
  const yaw=bearing(g.p,original.towards);
  g.p.yaw=yaw-Math.PI/2;
  for(let i=0;i<120;i++)g.walk(1/60,{side:1});
  assert.equal(g.guide,original);
  g.p.yaw=yaw;
  g.s.combat={};
  for(let i=0;i<60;i++)g.walk(1/60,{forward:1});
  assert.equal(calls,0);
  g.s.combat=null;
  for(let i=0;i<120;i++)g.walk(1/60,{forward:1});
  assert.equal(calls,1);
  assert.equal(g.floor.pin,0);
});
