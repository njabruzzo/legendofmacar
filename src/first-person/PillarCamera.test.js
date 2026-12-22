'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {bearing,dist}=require('./Underworld');

function burrow(){
  const g=fresh();
  for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=g.rooms.find(r=>r.id==='hulk-burrow').ix;
  for(const m of g.mobs)if(m.ix===g.s.ix)m.hp=0;
  g.cleanup();
  Object.assign(g.p,{x:-2.08,y:14.3,yaw:0,pitch:0});
  return g;
}

function camera(g){
  const c=g.behindCamera();
  assert(g.world.free(c.x,c.y,.24));
  assert(g.world.clear(g.p,c,.24));
  assert.ok(Math.abs(dist(g.p,c)-c.distance)<1e-8);
  return c.distance;
}

for(const start of [1.635796,2.571]){
  test('Hulk Burrow · turn both ways past the pillar at yaw '+start,()=>{
    const g=burrow(),distances=[];
    // The reported 1.635796 to 1.640796 turn jumped almost a metre.
    // Cross both edges of the easing region, including the exact tangent.
    for(let i=-26;i<=26;i++){
      g.p.yaw=start+i*.005;
      const d=camera(g);
      if(distances.length){
        const change=Math.abs(d-distances.at(-1));
        assert.ok(change<.15,'Camera jumped '+change+' m at yaw '+g.p.yaw);
      }
      if(i===0||i===1)assert.ok(d>1.25,'Keep the rear view at the tangent');
      distances.push(d);
    }
    for(let i=26;i>=-26;i--){
      g.p.yaw=start+i*.005;
      assert.equal(camera(g),distances.pop(),'Reverse turn follows the same path');
    }
  });
}

test('Hulk Burrow · sidestepping across the tangent keeps the rear view steady',()=>{
  const g=burrow();
  g.p.yaw=1.638;
  const origin={...g.p};
  let previous=camera(g);
  for(const side of [1,-1]){
    const before={...g.p};
    g.tick(.005/3.62,{side});
    assert.ok(Math.abs(dist(before,g.p)-.005)<1e-8);
    const d=camera(g);
    assert.ok(Math.abs(d-previous)<.1,'Camera jumped during a 5 mm step');
    previous=d;
  }
  assert.ok(dist(origin,g.p)<1e-8);
});

test('Hulk Burrow · solid pillar clearance, full reach and saved aim survive reload',()=>{
  const g=burrow(),pillar=g.area.props.find(o=>o.name==='Column_Broken');
  assert.equal(camera(g),2.6);
  g.p.yaw=bearing(pillar,g.p);
  const clearance=dist(g.p,pillar)-pillar.r-.24;
  assert.ok(Math.abs(camera(g)-clearance)<.003);
  g.p.yaw=1.635796;
  const saved=JSON.stringify(g.s),distance=camera(g);
  assert.equal(JSON.stringify(g.s),saved);
  g.s=JSON.parse(saved);
  g.reload();
  assert.ok(Math.abs(camera(g)-distance)<1e-8);
});
