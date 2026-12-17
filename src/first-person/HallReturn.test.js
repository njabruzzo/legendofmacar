'use strict';
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {dist}=require('./Underworld');

// Keep the full hall roster. Follow the escort home from an adjacent
// passage while the player is out of sight.
for(const [floor,key,from] of [[2,'goblinBoss',24],[2,'goblinBoss',21],[3,'spider',3],[4,'orcChief',16]]){
  const g=fresh();
  for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
  const m=g.mobs.find(m=>m.key===key&&g.world.areas[m.ix].boss);
  const start=g.world.areas[from],home={x:m.sx,y:m.sy};
  assert.ok(g.world.areas[m.ix].exits.includes(from));
  assert.ok(g.world.free(start.x,start.y,.35));
  Object.assign(m,{x:start.x,y:start.y,mode:'return'});
  let lastStep,turns=0;
  for(let i=0;i<1300&&m.mode==='return';i++){
    g.time=i*.02;
    const {x,y}=m;
    g.think(m,.02);
    const dx=m.x-x,dy=m.y-y;
    if(lastStep&&dx*lastStep.dx+dy*lastStep.dy < -1e-7)turns++;
    lastStep={dx,dy};
  }
  // One sharp turn around a guard is legal. Repeated reversals indicate
  // oscillation between the doorway and the patrol destination.
  assert.ok(turns<=1,key+' oscillated on the return route');
  assert.equal(m.mode,'idle',key+' returning from room '+from);
  assert.ok(dist(m,home)<2,key+' stranded returning from room '+from);
}
