'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function westCut(hz,target,pinFirst){
  const g=new Expedition(book,null,()=>.5);
  const walkTo=point=>{
    for(let i=0;i<8*hz&&dist(g.p,point)>.13;i++){
      g.p.yaw=bearing(g.p,point);
      g.walk(1/hz,{forward:1});
    }
    assert(dist(g.p,point)<=.13);
  };
  for(const ix of [1,4,2])walkTo(g.world.areas[ix]);
  // Visit the Supply Niche before marking it on the map.
  if(target===5){walkTo({x:2,y:32});walkTo(g.world.areas[2]);}
  if(pinFirst)g.command('pin',target);
  walkTo({x:20.2,y:32});
  walkTo({x:20,y:28});
  assert.equal(g.room.name,'West Cut');
  assert(g.floor.visited.includes(target));
  return g;
}

function followPin(g,hz,target){
  assert.equal(g.floor.pin,target);
  for(let i=0;i<20*hz&&g.s.ix!==target;i++){
    g.p.yaw=bearing(g.p,g.guide.towards);
    g.walk(1/hz,{forward:1});
  }
  assert.equal(g.s.ix,target,'Stalled in '+g.room.name+' at '+hz+' Hz');
  assert.equal(g.floor.pin,undefined);
  assert.equal(g.guide.goal.act,'pordoom');
}

for(const target of [0,5])for(const reload of [false,true]){
  test('West Cut barrels leave a route to room '+target+', reload='+reload,()=>{
    for(const hz of [30,60,144]){
      let g=westCut(hz,target,false);
      g.command('pin',target);
      if(reload)g=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
      followPin(g,hz,target);
    }
  });
}

for(const hz of [30,60,144]){
  test('Supply Niche pin escapes the gap between West Cut barrels at '+hz+' Hz',()=>{
    const g=westCut(hz,5,true);
    // Hold the old bearing until the barrels block both axes.
    const plan=g.guidance;
    let calls=0;
    g.guidance=function(){calls++;plan.call(this);};
    g.p.yaw=bearing(g.p,g.guide.towards);
    for(let i=0;i<5*hz;i++)g.walk(1/hz,{forward:1});
    assert.equal(calls,1);
    assert(dist(g.p,{x:19.4,y:28.57})<.1);

    const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
    followPin(g,hz,5);
    followPin(restored,hz,5);
  });
}
