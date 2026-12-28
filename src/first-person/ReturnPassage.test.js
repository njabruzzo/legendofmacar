'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {bearing,dist}=require('./Underworld');

test('Rat Run patrol returns around the West Cut corner after losing pursuit',()=>{
  const g=fresh(),dt=1/60;
  const [west,niche,run]=[2,5,8].map(ix=>g.world.areas[ix]);
  // Only the starting position is staged. Alert, pursuit and escape use game movement.
  g.s.ix=niche.ix;
  g.floor.visited.push(niche.ix);
  Object.assign(g.p,{x:niche.x,y:niche.y,yaw:0,pitch:0});
  g.refresh();
  const patrol=g.floor.foes[run.ix];
  assert.equal(patrol.length,3);
  const walk=(target,done)=>{
    for(let i=0;i<360&&!done();i++){
      g.face(bearing(g.p,target)-g.p.yaw);
      g.tick(dt,{forward:1});
    }
    assert(done(),'Missed waypoint '+target.x+','+target.y);
  };
  walk(run,()=>g.s.ix===run.ix&&g.s.combat);
  assert(patrol.every(m=>m.mode==='chase'));
  g.command('pin',niche.ix);
  assert.equal(g.floor.pin,niche.ix);
  walk(niche,()=>g.s.ix===niche.ix);
  assert.equal(g.floor.pin,undefined);
  assert(g.s.combat);
  g.command('search');
  assert(!g.floor.searched.includes(niche.ix));
  walk({x:niche.x,y:niche.y-1},()=>g.p.y>=niche.y-1.05);
  walk(west,()=>dist(g.p,west)<.1);
  for(let i=0;i<600&&g.s.combat;i++)g.tick(dt,{});
  assert(!g.s.combat);
  assert(patrol.some(m=>m.mode==='return'&&g.world.cell(m.x,m.y)===west));
  for(let i=0;i<45*60;i++)g.tick(dt,{});
  for(const m of patrol){
    assert(m.hp>0);
    assert.equal(m.mode,'idle','Stranded rat at '+m.x+','+m.y);
    assert.equal(g.world.cell(m.x,m.y).ix,run.ix);
  }
  walk(niche,()=>g.s.ix===niche.ix);
  assert(!g.s.combat);
  g.command('search');
  assert.deepEqual(g.floor.searched,[niche.ix]);
  assert.equal(g.s.kills,0);
});

test('Returning skeletons behind the paired barrels keep a path to the east door',()=>{
  const g=fresh();
  const room=g.world.areas[10],home=g.world.areas[11];
  // The two barrels block the way to the centre but leave the east side free.
  const start={x:room.x+4,y:room.y-3.7};
  assert(g.world.free(start.x,start.y,.35));
  assert(!g.world.clear(start,room,.35));
  const guards=g.floor.foes[home.ix];
  assert.equal(guards.length,2);
  for(const m of guards){
    Object.assign(m,start,{mode:'return',crossedHall:false,yaw:bearing(start,home)});
    g.mobs=[m];
    for(let i=0;i<45*30&&m.mode!=='idle';i++)g.think(m,1/30);
    assert.equal(m.mode,'idle');
    assert.equal(g.world.cell(m.x,m.y),home);
  }
});
