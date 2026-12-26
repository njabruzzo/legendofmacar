'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {fresh}=require('./Underworld.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const [floor,ix,act,id] of [
  [4,1,'tooth','grond_tooth_electrum_4'],
  [8,3,'hammer','holy_hammer']
]){
  function besideRelic(){
    const g=fresh();
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=ix;
    if(act==='tooth')g.passUnseen(ix);
    else{
      g.alert(ix);
      for(const m of g.floor.foes[ix])m.hp=0;
      g.cleanup();
    }
    const relic=g.items.find(item=>item.ix===ix&&item.act===act);
    const cask=g.area.props.find(prop=>prop.name==='Barrel'&&prop.h<1);
    // The relic is at Macar's feet but still in the forward use cone.
    Object.assign(g.p,{x:relic.x-.04,y:relic.y+.01,pitch:-.3});
    g.p.yaw=bearing(g.p,cask);
    assert(g.world.free(g.p.x,g.p.y,.33)&&g.world.clear(g.area,g.p,.33));
    assert(dist(g.p,relic)<.05&&g.canReachProp(cask)&&g.aimedAtCask(cask,0));
    assert(!g.s.combat&&!g.approach()&&!g.s.found.includes(id));
    return {g,relic,cask};
  }

  test('Search the short cask before taking the '+act+' underfoot',()=>{
    const {g,relic}=besideRelic();
    assert.equal(g.nearby()?.act,'barrel');
    g.command('use');
    assert(g.floor.searched.includes(ix)&&!g.s.found.includes(id));
    const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)),g.rng);
    for(const game of [g,restored]){
      assert.equal(game.nearby(),null);
      const bag=JSON.stringify(game.s.bag);
      game.command('use');
      assert.equal(JSON.stringify(game.s.bag),bag);
      assert(!game.s.found.includes(id));
      game.p.yaw=bearing(game.p,relic);
      assert.equal(game.nearby()?.act,act);
      game.command('use');
      assert(game.s.found.includes(id));
    }
  });

  test('Looking past the cask or directly at the '+act+' keeps the relic available',()=>{
    const {g,relic,cask}=besideRelic();
    g.p.pitch=.2;
    assert(!g.aimedAtCask(cask,0));
    assert.equal(g.nearby(),relic);
    g.p.pitch=-.3;
    g.p.yaw+=.2;
    assert(!g.aimedAtCask(cask,.2));
    assert.equal(g.nearby(),relic);
    g.p.yaw=bearing(g.p,relic);
    assert.equal(g.nearby(),relic);
    g.command('use');
    assert(g.s.found.includes(id)&&!g.floor.searched.includes(ix));
  });
}

test('Queen Hall · looking past the altar at the far barrel leaves the tooth and coin alone',()=>{
  const g=fresh(482);
  for(let n=2;n<=3;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=4;
  g.alert(4);
  Object.assign(g.p,{x:15.5480195,y:-1.7680195,yaw:Math.PI/4,pitch:-.21});
  assert(g.world.free(g.p.x,g.p.y,.33));
  g.command('use');
  assert.match(g.message,/guarded/);
  for(const foe of g.floor.foes[4])foe.hp=0;
  g.cleanup();
  const cask=g.area.props.find(o=>o.name==='Barrel'&&o.h>1);
  assert(dist(g.p,cask)>4&&g.aimedDistantProp(cask,6)&&g.aimedAtCask(cask,0));
  const {xp,bag:{gp}}=g.s,found=[...g.s.found];
  g.command('use');
  assert.equal(g.s.bag.gp,gp);
  assert.equal(g.s.xp,xp);
  assert.deepEqual(g.s.found,found);
  assert.equal(g.nearby(),null);
  assert.equal(g.distantSupply(),'supplies');
  g.p.yaw+=.14;
  assert.equal(g.nearby()?.act,'tooth');
  g.p.yaw=Math.PI/4;
  g.p.pitch=0;
  assert.equal(g.nearby()?.act,'tooth');
  g.behindMacar=true;
  g.p.pitch=-.07;
  g.tick(.05,{sneak:true});
  assert(g.rearViewClear(g.behindCamera()));
  assert.equal(g.nearby(),null);

  // Move until the altar itself is in front of the same barrel.
  Object.assign(g.p,{x:16.25,y:-.8,pitch:-.09});
  g.p.yaw=bearing(g.p,cask);
  assert(g.rearViewClear(g.behindCamera()));
  assert(g.aimedAtCask(cask,0));
  assert.equal(g.nearby()?.act,'tooth');
  g.behindMacar=false;
  g.tick(.05,{});
  g.p.pitch=-.29;
  assert(g.aimedAtCask(cask,0));
  assert.equal(g.nearby()?.act,'tooth');
  Object.assign(g.p,{x:15.5480195,y:-1.7680195});
  g.p.yaw=bearing(g.p,g.area.anchor);
  g.p.pitch=-.52;
  g.command('use');
  assert.equal(g.s.bag.gp,gp-1);
  assert.equal(g.s.xp,xp+500);
  assert(g.s.found.includes('grond_tooth_electrum_3'));
});

for(const choice of ['wear','break']){
  test('Chapel · keep the distant supply hint after choosing to '+choice+' the crown',()=>{
    const g=fresh();
    g.s.ix=g.items.find(o=>o.act==='crown').ix;
    g.alert(g.s.ix);
    for(const foe of g.mobs)foe.hp=0;
    g.cleanup();
    g.command('crown',choice);
    const cask=g.area.props.find(o=>o.name==='Barrel'&&o.h>1);
    Object.assign(g.p,{x:33.6,y:-.7,pitch:0});
    g.p.yaw=bearing(g.p,cask);
    assert.equal(g.nearby()?.act,'tooth');
    g.p.pitch=-.21;
    assert.equal(g.nearby(),null);
    assert.equal(g.distantSupply(),'supplies');
  });
}
