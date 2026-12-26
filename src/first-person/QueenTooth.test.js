'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {angle,bearing,dist}=require('./Underworld');

function queenHall(combat=false){
  const g=fresh(482);
  for(const n of [2,3]){g.floor.lever=true;g.travel(n);}
  g.s.ix=4;
  if(combat)g.alert(4);
  else{
    for(const m of g.mobs)if(m.ix===4)m.hp=0;
    g.cleanup();
  }
  const crystal=g.area.crystals[1],tooth=g.area.anchor;
  Object.assign(g.p,{x:15.2,y:-2.8,pitch:-.1});
  g.p.yaw=bearing(g.p,crystal);
  const offset=Math.abs(angle(g.p.yaw-bearing(g.p,tooth)));
  assert(g.world.free(g.p.x,g.p.y,.33));
  assert(g.aimedDistantProp(crystal,Infinity)&&g.sightsStone(crystal,0,0,1.5));
  assert(dist(g.p,tooth)<2.7&&offset>.35&&offset<.67);
  assert.equal(!!g.s.combat,combat);
  if(!combat)assert(!g.approach());
  return g;
}
const progress=g=>[g.teeth,g.s.bag.gp,g.s.xp];

test('Queen Hall · looking past the tooth at the east crystal preserves the coin',()=>{
  const g=queenHall(),before=progress(g),target=g.nearby();
  g.command('use');
  assert.deepEqual(progress(g),before);
  assert.equal(target,null);
});

for(const mode of ['level aim','direct tooth aim','blocked west crystal']){
  test('Queen Hall · '+mode+' keeps the tooth available',()=>{
    const g=queenHall(),[teeth,gold,xp]=progress(g);
    if(mode==='level aim')g.p.pitch=0;
    if(mode==='direct tooth aim')g.p.yaw=bearing(g.p,g.area.anchor);
    if(mode==='blocked west crystal'){
      const west=g.area.crystals[0];
      Object.assign(g.p,{x:19,y:-1});
      g.p.yaw=bearing(g.p,west);
      assert(g.world.free(g.p.x,g.p.y,.33)&&!g.approach());
      assert(!g.aimedDistantProp(west,Infinity)&&g.sightsStone(west,0,0,1.5));
    }
    assert.equal(g.nearby()?.act,'tooth');
    g.command('use');
    assert.deepEqual(progress(g),[teeth+1,gold-1,xp+500]);
  });
}

test('Queen Hall · sighting the crystal in combat keeps the guarded warning',()=>{
  const g=queenHall(true),before=progress(g);
  assert.equal(g.nearby()?.act,'tooth');
  g.command('use');
  assert.match(g.message,/guarded/i);
  assert.deepEqual(progress(g),before);
});

test('Queen Hall · the tooth at Macar’s side also waits while he sights the crystal',()=>{
  const g=queenHall(),before=progress(g);
  Object.assign(g.p,{x:16.5,y:-2});
  const crystal=g.area.crystals[1];
  g.p.yaw=bearing(g.p,crystal);
  assert(g.world.free(g.p.x,g.p.y,.33)&&dist(g.p,g.area.anchor)<.96);
  assert(g.aimedDistantProp(crystal,Infinity)&&g.sightsStone(crystal,0,0,1.5));
  assert.equal(g.nearby(),null);
  g.command('use');
  assert.deepEqual(progress(g),before);
  g.p.pitch=0;
  assert.equal(g.nearby()?.act,'tooth');
});
