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
