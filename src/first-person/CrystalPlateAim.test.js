'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {bearing,dist}=require('./Underworld');

function walk(g,x,y){
  const to={x,y};
  for(let i=0;dist(g.p,to)>.046;i++){
    assert(i<180,'Unable to walk past the pressure plate');
    g.face(bearing(g.p,to)-g.p.yaw);
    g.tick(.025,{forward:1});
  }
}

function burrow(){
  const g=fresh(482);
  for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=4;
  for(const m of g.mobs)if(m.ix===4)m.hp=0;
  g.cleanup();
  const crystal=g.area.crystals[0],plate=g.items.find(o=>o.ix===4&&o.act==='trap');
  Object.assign(g.p,{x:g.area.x,y:g.area.y,pitch:0});
  walk(g,-.8,32);
  walk(g,-.8,27.84);
  g.face(bearing(g.p,crystal)-g.p.yaw);
  g.p.pitch=-.18;
  assert(dist(g.p,plate)>.68&&dist(g.p,plate)<.96);
  assert(Math.cos(bearing(g.p,plate)-g.p.yaw)<0);
  assert(g.aimedDistantProp(crystal,Infinity)&&g.sightsStone(crystal,0,0,1.5));
  assert(!g.floor.traps[4]&&!g.approach());
  g.rng=()=>0; // A manual disarm would fail and release steam.
  return {g,plate,crystal};
}

test('Xorn West · aiming down at distant shards leaves the rear plate armed',()=>{
  const {g}=burrow(),hp=g.s.party[0].hp,xp=g.s.xp;
  const target=g.nearby();
  g.command('use');
  assert.equal(g.s.party[0].hp,hp);
  assert.equal(g.s.xp,xp);
  assert(!g.floor.traps[4]);
  assert.equal(target,null);
});

for(const aim of ['level','direct','past the shards','below the shards']){
  test('Xorn West · retain pressure plate interaction when aiming '+aim,()=>{
    const {g,plate}=burrow(),hp=g.s.party[0].hp;
    if(aim==='level')g.p.pitch=0;
    else if(aim==='direct')g.face(bearing(g.p,plate)-g.p.yaw);
    else if(aim==='past the shards')g.face(.14);
    else g.p.pitch=-.5;
    assert.equal(g.nearby()?.act,'trap');
    g.command('use');
    assert(g.floor.traps[4]);
    assert.equal(g.s.party[0].hp,hp-8);
  });
}

test('Xorn West · approaching the shards sounds the stone and leaves the plate armed',()=>{
  const {g,crystal}=burrow();
  walk(g,-3.25,29.47);
  g.face(bearing(g.p,crystal)-g.p.yaw);
  assert.equal(g.nearby()?.act,'stone');
  g.command('use');
  assert.deepEqual(g.fx.stone,{ix:8,kind:'ore'});
  assert(!g.floor.traps[4]);
});

test('Xorn West · sighting distant shards beside the plate avoids accidental steam',()=>{
  const {g,plate,crystal}=burrow();
  walk(g,-.8,26.86);
  walk(g,-.25,26.86);
  g.face(bearing(g.p,crystal)-g.p.yaw);
  const offset=Math.acos(Math.cos(bearing(g.p,plate)-g.p.yaw));
  assert(offset>.67&&offset<Math.PI/2);
  assert(dist(g.p,plate)>.68&&dist(g.p,plate)<.96);
  assert(g.aimedDistantProp(crystal,Infinity)&&g.sightsStone(crystal,0,0,1.5));
  assert(!g.floor.traps[4]&&!g.approach());
  const hp=g.s.party[0].hp;
  g.command('use');
  assert.equal(g.s.party[0].hp,hp);
  assert(!g.floor.traps[4]);
  g.p.pitch=0;
  assert.equal(g.nearby()?.act,'trap');
});

test('Widow’s Walk · looking past a plate at distant shards does not roll Disarm',()=>{
  const g=fresh(482);
  g.s.ix=10;
  for(const m of g.mobs)if(m.ix===10)m.hp=0;
  g.cleanup();
  const crystal=g.area.crystals[0],plate=g.items.find(o=>o.ix===10&&o.act==='trap');
  Object.assign(g.p,{x:17.77,y:3.82,pitch:0});
  g.p.yaw=bearing(g.p,crystal);
  assert(g.world.free(g.p.x,g.p.y,.33));
  assert(dist(g.p,plate)>.96&&dist(g.p,plate)<2.7);
  const offset=Math.abs(bearing(g.p,plate)-g.p.yaw);
  assert(offset>.15&&offset<.67);
  assert.equal(g.nearby()?.act,'trap','Level aim retains the forward shortcut');
  g.p.pitch=-.076;
  assert(g.aimedDistantProp(crystal,Infinity)&&g.sightsStone(crystal,0,0,1.5));
  const hp=g.s.party[0].hp;
  g.rng=()=>0;
  g.command('use');
  assert.equal(g.s.party[0].hp,hp);
  assert(!g.floor.traps[10]);
  g.p.yaw=bearing(g.p,plate);
  assert.equal(g.nearby()?.act,'trap');
  g.command('use');
  assert(g.floor.traps[10]);
  assert.equal(g.s.party[0].hp,hp-2);
});
