'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,dist,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const g=new Expedition(book,null,()=>.5);
for(const h of g.s.party)h.up=true;
g.s.scout=1;g.refresh();
function walk(x,y){
  const destination={x,y};
  for(let n=0;n<500&&dist(g.p,destination)>.02;n++){
    g.face(bearing(g.p,destination)-g.p.yaw);
    g.tick(1/60,{forward:Math.min(1,dist(g.p,destination)*60/3.62)});
  }
  assert(dist(g.p,destination)<.02);
}
// The barrel and pillar at the north-east wall block the regular ranks.
walk(32,64);walk(37.2,64);walk(37.2,59);walk(36,59);
g.face(.26-g.p.yaw);
g.command('rally');
function distinct(){
  assert.equal(g.company.length,4);
  for(const [i,a] of g.company.entries()){
    assert(g.world.free(a.x,a.y,.4)&&g.world.clear(g.p,a),'Reachable, unobstructed station');
    assert(dist(g.p,a)>1.3,'Out of the hidden zone around the player');
    assert(g.company.slice(0,i).every(b=>dist(a,b)>=1.13),'No stacked brothers');
  }
}
distinct();
for(let n=0;n<100;n++)g.tick(1/60);
distinct();
walk(37.2,59);walk(37.2,64);walk(32,64);
g.face(-g.p.yaw);g.command('rally');
distinct();
for(const [i,a] of g.company.entries()){
  const x=(i-1.5)*1.43;
  assert(Math.abs(a.x-g.p.x-x)<1e-6&&Math.abs(a.y-g.p.y+3.55-Math.abs(x)*.19)<1e-6,
    'Keep the ordinary front row when it fits');
}
