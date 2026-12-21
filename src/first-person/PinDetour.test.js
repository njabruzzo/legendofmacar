'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');


for(const [n,ix,sector,act] of [[2,2,11,'chest'],[4,3,5,'stair'],[6,2,5,'stair'],[7,2,5,'stair'],[8,2,5,'stair']]){
  test('Compass leads around the '+act+' on floor '+n,()=>{
    for(const hz of [30,60,120])for(const run of [false,true]){
      const g=new Expedition(book,null,()=>.5);
      for(let floor=2;floor<=n;floor++){
        g.floor.lever=true;
        g.travel(floor);
      }
      g.floor.cleared=g.rooms.map(r=>r.ix);
      g.mobs=[];
      g.s.ix=ix;
      const a=g.area,r=a.size-.6,angle=sector*Math.PI/6;
      Object.assign(g.p,{x:a.x+r*Math.cos(angle),y:a.y+r*Math.sin(angle)});
      g.refresh();
      g.command('pin',0);
      for(let i=0;g.s.ix!==0;i++){
        assert(i<45*hz);
        const {x,y}=g.p;
        g.p.yaw=bearing(g.p,g.guide.towards);
        g.walk(1/hz,{forward:1,run});
        assert(dist(g.p,{x,y})>.001);
      }
      assert.equal(g.floor.pin,undefined);
      assert(g.items.some(o=>o.ix===ix&&o.act===act));
    }
  });
}

test('Returning for the rite from behind the arrival lift gives a walkable bearing',()=>{
  const seed=new Expedition(book,null,()=>.5);
  for(let n=2;n<=10;n++){
    seed.floor.guard=seed.floor.lever=true;
    seed.travel(n);
  }
  for(const m of seed.mobs)m.hp=0;
  seed.cleanup();
  seed.s.found.push('holy_hammer','holy_anvil');
  for(const [left,reload] of [[19,false],[19,true],[28,false]])for(const hz of [30,60,120])for(const run of [false,true]){
    let g=new Expedition(book,JSON.parse(JSON.stringify(seed.s)),()=>.5);
    // Stop directly behind the lift or continue across to the other side.
    for(const [frames,side,forward] of [[19,1,0],[43,0,-1],[left,-1,0]])
      for(let i=0;i<frames;i++)g.walk(1/60,{side,forward});
    const lift=g.items.find(o=>o.act==='return'&&o.ix===0);
    assert(g.p.y>lift.y&&dist(g.p,lift)<.8);
    if(reload)g=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
    assert.equal(g.guide.goal.act,'ritual');
    for(let i=0;g.nearby()!==g.guide.goal;i++){
      assert(i<15*hz);
      const {x,y}=g.p;
      g.p.yaw=bearing(g.p,g.guide.towards);
      g.walk(1/hz,{forward:1,run});
      assert(dist(g.p,{x,y})>.001,'Compass stalled at '+g.room.name);
    }
    g.command('use');
    assert.equal(g.guide.goal.act,'smash');
  }
});

for(const n of [6,9])test('Compass clears the offset arrival lift on floor '+n,()=>{
  for(const pier of [false,true])for(const hz of [30,60,120])for(const run of [false,true]){
    let g=new Expedition(book,null,()=>.5);
    for(let floor=2;floor<=n;floor++){
      g.floor.guard=g.floor.lever=true;
      g.travel(floor);
    }
    // Cross behind the lift from the east, or reload beside the western pier.
    const path=pier?[[96,-1,0],[77,0,-1],[9,1,0]]:[[17,-1,0],[44,0,-1],[24,-1,0]];
    for(const [frames,side,forward] of path)
      for(let i=0;i<frames;i++)g.walk(pier?1/120:1/60,{side,forward});
    const lift=g.items.find(o=>o.act==='return'&&o.ix===0);
    assert(g.p.x<lift.x&&g.p.y>lift.y&&dist(g.p,lift)<.7);
    if(pier)g=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
    for(let i=0;g.s.ix===0;i++){
      assert(i<6*hz);
      const {x,y}=g.p;
      g.p.yaw=bearing(g.p,g.guide.towards);
      g.walk(1/hz,{forward:1,run});
      assert(dist(g.p,{x,y})>.001);
    }
  }
});


for(const n of [6,9])test('Pinned distance never increases behind the offset lift on floor '+n,()=>{
  const g=new Expedition(book,null,()=>.5);
  for(let floor=2;floor<=n;floor++){
    g.floor.guard=g.floor.lever=true;
    g.travel(floor);
  }
  // Start between the western pier and the lift and pin the room to the north.
  const a=g.area;
  Object.assign(g.p,{x:a.x-3.29,y:a.y+4.81});
  assert(g.world.free(g.p.x,g.p.y,.29));
  g.command('pin',a.exits[0]);
  assert.equal(g.floor.pin,a.exits[0]);
  const metres=()=>Math.ceil(dist(g.p,g.guide.waypoint)+g.guide.remaining);
  for(let i=0;g.s.ix===0;i++){
    assert(i<6*60);
    const before=metres();
    g.p.yaw=bearing(g.p,g.guide.towards);
    g.walk(1/60,{forward:1});
    if(g.s.ix===0)assert(metres()<=before,'Pin distance jumped from '+before+' to '+metres()+' m');
  }
  assert.equal(g.s.ix,a.exits[0]);
  assert.equal(g.floor.pin,undefined);
});

test('A sprint clears the western pier on the second floor when following a pin',()=>{
  const g=new Expedition(book,null,()=>.5);
  g.floor.guard=g.floor.lever=true;
  g.travel(2);
  Object.assign(g.p,{x:12.905,y:59.28});
  assert(g.world.free(g.p.x,g.p.y,.29));
  assert.equal(g.world.cell(g.p.x,g.p.y).ix,0);
  g.command('pin',1);
  assert.equal(g.floor.pin,1);
  for(let i=0;i<6*30&&g.s.ix===0;i++){
    g.p.yaw=bearing(g.p,g.guide.towards);
    g.walk(1/30,{forward:1,run:true});
  }
  assert.equal(g.s.ix,1);
  assert.equal(g.floor.pin,undefined);
});

for(const hz of [30,60,120])for(const run of [false,true]){
  test('Floor II pin clears the northeast barrels at '+hz+' Hz, run='+run,()=>{
    const g=new Expedition(book,null,()=>.5);
    g.floor.guard=g.floor.lever=true;
    g.travel(2);
    Object.assign(g.p,{x:20,y:59});
    assert(g.world.free(g.p.x,g.p.y,.29));
    assert.equal(g.world.cell(g.p.x,g.p.y).ix,0);
    g.command('pin',1);
    assert.equal(g.floor.pin,1);
    for(let i=0;i<10*hz&&g.s.ix===0;i++){
      g.p.yaw=bearing(g.p,g.guide.towards);
      g.walk(1/hz,{forward:1,run});
    }
    assert.equal(g.s.ix,1,'Compass stopped at '+g.p.x+', '+g.p.y);
    assert.equal(g.floor.pin,undefined);
  });
}

for(const hz of [30,60,120])for(const run of [false,true]){
  test('Floor III pin clears the northwest candelabrum at '+hz+' Hz, run='+run,()=>{
    const g=new Expedition(book,null,()=>.5);
    for(let n=2;n<=3;n++){
      g.floor.guard=g.floor.lever=true;
      g.travel(n);
    }
    Object.assign(g.p,{x:10.5,y:42.5});
    assert(g.world.free(g.p.x,g.p.y,.29));
    assert.equal(g.world.cell(g.p.x,g.p.y).ix,0);
    g.command('pin',2);
    assert.equal(g.floor.pin,2);
    const metres=()=>Math.ceil(dist(g.p,g.guide.waypoint)+g.guide.remaining);
    for(let i=0;i<10*hz&&g.s.ix===0;i++){
      const before=metres();
      g.p.yaw=bearing(g.p,g.guide.towards);
      g.walk(1/hz,{forward:1,run});
      if(g.s.ix===0)assert(metres()<=before,'Pin distance jumped from '+before+' to '+metres()+' m');
    }
    assert.equal(g.s.ix,2,'Compass stopped at '+g.p.x+', '+g.p.y);
    assert.equal(g.floor.pin,undefined);
  });
}
