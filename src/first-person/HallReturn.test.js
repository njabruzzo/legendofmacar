'use strict';
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {dist,bearing}=require('./Underworld');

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

// Retreat in single file from the side of a passage with the rest of the
// room still occupied. The shaman has to pass two returning escorts.
for(const [floor,from,to,offset] of [[1,3,7,1.3],[1,13,9,1.3],[1,8,15,-1.3],[2,10,5,1.3]]){
  for(const hz of [30,60,120]){
    const g=fresh();
    if(floor===2){g.floor.lever=true;g.travel(2);}
    const start=g.world.areas[from],home=g.world.areas[to],yaw=bearing(start,home);
    const pack=g.mobs.filter(m=>m.ix===to&&!m.guard&&!m.boss);
    assert(pack.length>=2&&home.exits.includes(from));
    g.mobs=g.mobs.filter(m=>m.ix!==to).concat(pack);
    Object.assign(g.p,{x:200,y:200});
    pack.forEach((m,i)=>{
      m.x=start.x+offset*Math.cos(yaw)+i*1.45*Math.sin(yaw);
      m.y=start.y+offset*Math.sin(yaw)-i*1.45*Math.cos(yaw);
      assert(g.world.free(m.x,m.y,.35));
      m.mode='return';
    });
    for(let i=0;i<30*hz;i++){
      g.time=i/hz;
      for(const m of pack)g.think(m,1/hz);
    }
    for(const m of pack){
      assert.equal(m.mode,'idle',m.key+' from '+from+' at '+hz+' Hz');
      assert(Math.hypot(m.x-m.sx,m.y-m.sy)<2);
    }
  }
}
