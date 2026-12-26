'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {angle,bearing,dist}=require('./Underworld');

function vaultRoom(mode){
  const g=fresh(482);
  g.floor.lever=true;
  g.travel(2);
  g.s.ix=11;
  if(mode==='guarded')g.alert(11);
  else{
    for(const foe of g.floor.foes[11])foe.hp=0;
    g.cleanup();
  }
  g.floor.open[11]=true;
  g.refresh();
  const chest=g.items.find(o=>o.ix===11&&o.act==='vault');
  const crystal=g.area.crystals[mode==='blocked'?0:1];
  Object.assign(g.p,{x:-7.135,y:16.6,pitch:-.1});
  if(mode==='rear')Object.assign(g.p,{x:-5.935,y:16.2});
  if(mode==='blocked')g.p.y=16;
  g.p.yaw=bearing(g.p,crystal);
  assert(g.world.free(g.p.x,g.p.y,.33)&&!g.approach());
  assert.equal(g.interactionGuarded('vault'),mode==='guarded');
  assert.equal(g.aimedDistantProp(crystal,Infinity),mode!=='blocked');
  assert(g.sightsStone(crystal,0,0,1.5));
  const offset=Math.abs(angle(g.p.yaw-bearing(g.p,chest)));
  if(mode==='rear')assert(offset>Math.PI/2&&dist(g.p,chest)<.96);
  else assert(offset<.67&&dist(g.p,chest)*Math.sin(offset)>chest.h/2);
  if(mode==='direct')g.p.yaw=bearing(g.p,chest);
  if(mode==='level')g.p.pitch=0;
  return g;
}

for(const mode of ['front','rear','guarded']){
  test('II · looking toward the east crystal leaves vault loot untouched · '+mode,()=>{
    const g=vaultRoom(mode),bag={...g.s.bag},xp=g.s.xp;
    const target=g.nearby();
    g.command('use');
    assert(!g.floor.vaults[11]);
    assert.equal(g.s.xp,xp);
    assert.deepEqual({...g.s.bag},bag);
    if(mode==='guarded'){
      assert.equal(target?.act,'vault');
      assert.match(g.message,/guarded/i);
    }else assert.equal(target,null);
  });
}

for(const mode of ['direct','level','blocked']){
  test('II · '+mode+' aim retains access to the secret vault',()=>{
    const g=vaultRoom(mode),xp=g.s.xp;
    assert.equal(g.nearby()?.act,'vault');
    g.command('use');
    assert(g.floor.vaults[11]);
    assert.equal(g.s.xp,xp+150);
  });
}

test('Goblin Watch · sneaking brings the iron lid into the crystal sightline',()=>{
  const g=fresh(482);
  g.s.ix=7;
  g.alert(7);
  for(const foe of g.floor.foes[7])foe.hp=0;
  g.cleanup();
  g.floor.open[7]=true;
  g.refresh();
  const crystal=g.area.crystals[1];
  Object.assign(g.p,{x:47.14,y:8.81,pitch:-.06});
  g.p.yaw=bearing(g.p,crystal);
  assert(g.world.free(g.p.x,g.p.y,.33));
  assert(g.aimedDistantProp(crystal,Infinity)&&g.sightsStone(crystal,0,0,1.5));
  assert.equal(g.nearby(),null);
  g.tick(.05,{sneak:true});
  assert(g.aimedDistantProp(crystal,Infinity)&&g.sightsStone(crystal,0,0,1.5));
  assert.equal(g.nearby()?.act,'vault');
  g.command('use');
  assert(g.floor.vaults[7]);
});
