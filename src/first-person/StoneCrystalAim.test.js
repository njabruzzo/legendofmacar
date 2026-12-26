'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {bearing,dist}=require('./Underworld');

function hall(guarded=false){
  const g=fresh(482);
  for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=3;
  if(!guarded){
    for(const m of g.mobs)if(m.ix===g.s.ix)m.hp=0;
    g.cleanup();
  }
  const crystal=g.area.crystals[0],tooth=g.items.find(o=>o.act==='tooth');
  Object.assign(g.p,{x:16.6,y:-2.42,pitch:-.18});
  g.p.yaw=bearing(g.p,crystal);
  assert(g.world.free(g.p.x,g.p.y,.29));
  assert(dist(g.p,tooth)<.96&&Math.cos(bearing(g.p,tooth)-g.p.yaw)<0);
  assert(g.aimedDistantProp(crystal,6)&&g.sightsStone(crystal,0,0,1.5));
  assert.equal(g.interactionGuarded('tooth'),guarded);
  return {g,crystal,tooth};
}
const progress=g=>[g.teeth,g.s.bag.gp,g.s.xp];

test('Stone Hall · sighting the distant west crystal leaves the tooth behind Macar untouched',()=>{
  const {g}=hall(),before=progress(g);
  const target=g.nearby();
  g.command('use');
  assert.deepEqual(progress(g),before);
  assert.equal(target,null);
});

test('Stone Hall · walking up to the west crystal reveals the Vein Cut',()=>{
  const {g,crystal}=hall(),before=progress(g);
  for(let i=0;i<82;i++)g.slide(g.p,-.05,0,.29);
  g.p.yaw=bearing(g.p,crystal);
  assert(g.canReachProp(crystal));
  assert.equal(g.nearby()?.act,'stone');
  g.command('use');
  assert.deepEqual(g.fx.stone,{ix:8,kind:'ore'});
  assert.deepEqual(progress(g),before);
});

for(const aim of ['turning to the tooth','level aim toward the crystal']){
  test('Stone Hall · '+aim+' keeps the cursed pickup',()=>{
    const {g,tooth}=hall(),[teeth,gold,xp]=progress(g);
    if(aim==='turning to the tooth')g.p.yaw=bearing(g.p,tooth);
    else g.p.pitch=0;
    assert.equal(g.nearby()?.act,'tooth');
    g.command('use');
    assert.deepEqual(progress(g),[teeth+1,gold-1,xp+500]);
  });
}

test('Stone Hall · sighting the crystal keeps the guarded tooth warning',()=>{
  const {g}=hall(true),before=progress(g);
  assert.equal(g.nearby()?.act,'tooth');
  g.command('use');
  assert.match(g.message,/guarded/i);
  assert.deepEqual(progress(g),before);
});

test('Stone Hall · the east crystal also protects against accidental pickup',()=>{
  const {g,tooth}=hall(),c=g.area.crystals[1],before=progress(g);
  Object.assign(g.p,{x:17.86,y:-1.5,pitch:-.15});
  g.p.yaw=bearing(g.p,c);
  assert(g.world.free(g.p.x,g.p.y,.29));
  assert(dist(g.p,tooth)<.96&&Math.cos(bearing(g.p,tooth)-g.p.yaw)<0);
  assert(g.aimedDistantProp(c,6)&&g.sightsStone(c,0,0,1.5));
  g.command('use');
  assert.deepEqual(progress(g),before);
  assert.equal(g.nearby(),null);
});

test('Stone Hall · looking past or below the shards preserves nearby pickup',()=>{
  const {g}=hall();
  g.p.yaw+=.13;
  assert.equal(g.nearby()?.act,'tooth');
  g.p.yaw-=.13;
  g.p.pitch=-.4;
  assert.equal(g.nearby()?.act,'tooth');
});

test('East crystals beyond six metres protect the rear tooth only on downward aim',()=>{
  for(const floor of [3,5,6,7]){
    const g=fresh(482);
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    const tooth=g.items.find(o=>o.act==='tooth');
    g.s.ix=tooth.ix;
    for(const m of g.mobs)if(m.ix===tooth.ix)m.hp=0;
    g.cleanup();
    const crystal=g.area.crystals[1],before=progress(g);
    Object.assign(g.p,{x:tooth.x+.52,y:tooth.y-.30,pitch:-.13});
    g.p.yaw=bearing(g.p,crystal);
    assert(g.world.free(g.p.x,g.p.y,.29)&&g.world.clear(g.p,crystal));
    assert(dist(g.p,crystal)>6&&Math.cos(bearing(g.p,tooth)-g.p.yaw)<0);
    g.command('use');
    assert.deepEqual(progress(g),before);
    g.p.pitch=0;
    g.command('use');
    assert.deepEqual(progress(g),[before[0]+1,before[1]-1,before[2]+500]);
  }
});
