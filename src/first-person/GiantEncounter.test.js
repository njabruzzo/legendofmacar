'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

// Walk straight from the ninth lift into the solitary giant's first Slam.
// GiantClose covers projection at 1.692 m. Holding forward used to put
// Macar just 0.65 m away with both eyes behind the camera at impact.
for(const hz of [30,60,120]){
  const g=new Expedition(book,null,()=>.6);
  for(let i=2;i<=9;i++){
    g.floor.lever=true;
    g.command('travel',i);
  }
  const giant=g.mobs.find(m=>m.key==='firegiant'&&g.rooms[m.ix].id==='firegiant');
  const dt=1/hz;
  for(let frame=0;frame<12*hz&&!giant.hits;frame++){
    g.p.yaw=bearing(g.p,giant);
    g.tick(dt,{forward:1});
    assert(dist(g.p,giant)>=1.692,'Camera must stay clear through the windup');
  }
  assert.equal(giant.attack,'Slam');
  assert.equal(giant.outcome,'hit');
  assert.equal(g.aim(2.78,.63),giant,'Macar can retaliate from the standoff');

  // A deliberate dodge still crosses the giant. On landing, an overlap
  // must allow walking away but cannot deepen in either direction.
  g.dodge(0,1);
  for(let frame=0;frame<.30*hz;frame++)g.tick(dt);
  assert(g.p.y<giant.y&&dist(g.p,giant)<1.69);
  const before=dist(g.p,giant);
  g.slide(giant,0,-.1,.35);
  g.slide(g.p,0,.1,.29);
  assert.equal(dist(g.p,giant),before);
  // Preserve the escape test and separately replay a stationary landing.
  const landing=JSON.parse(JSON.stringify(g.s));
  for(let frame=0;frame<.35*hz;frame++)g.tick(dt,{forward:1});
  assert(dist(g.p,giant)>1.7,'Free to walk out of an overlap');

  const idle=new Expedition(book,landing,()=>.6);
  const foe=idle.mobs.find(m=>m.key==='firegiant'&&m.ix===giant.ix);
  const player={...idle.p};
  assert.equal(dist(idle.p,foe),before);
  for(let frame=0;frame<hz;frame++){
    const previous={...foe};
    idle.tick(dt);
    assert.equal(dist(idle.p,player),0,'The giant gives ground without moving the camera');
    assert(dist(previous,foe)<=1.65*dt+1e-8,'No teleport on landing');
    if(previous.recovery>dt)assert.equal(dist(previous,foe),0,'Plant feet until recovery ends');
  }
  assert(dist(idle.p,foe)>=1.692,'Restore a readable gap after a stationary landing');
  for(let frame=0;frame<hz*3&&foe.hits<2;frame++)idle.tick(dt);
  assert.equal(foe.hits,2,'The next swing is still in reach');
  assert.equal(foe.outcome,'hit');
}
