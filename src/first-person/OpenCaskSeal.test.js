'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const [floor,ix,x,y,yaw,pitch] of [
  [7,10,52.38,31.18,-.57637522,-.23123207],
  [8,5,.83,10.65,1.77829255,-.13420765],
  [9,3,32.83,-5.35,1.77829255,-.13420765],
  [10,4,48.83,-4.37,1.77829255,-.13420765]
])test('Floor '+floor+' · looking into a searched barrel keeps the rear seal shut',()=>{
  const g=new Expedition(book,null,()=>.5);
  for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=ix;
  if(g.floor.foes[ix])g.passUnseen(ix);
  g.refresh();
  Object.assign(g.p,{x,y,yaw,pitch});
  assert(g.world.free(x,y,.33));
  const barrel=g.nearby();
  assert.equal(barrel?.act,'barrel');
  assert(g.lookingIntoCask(barrel));
  g.command('use');
  assert(g.floor.searched.includes(ix));
  const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
  for(const game of [g,restored]){
    for(let i=0;i<120;i++)game.tick(1/60,{});
    const bag={...game.s.bag};
    game.command('use');
    assert(!game.floor.open[ix],'Repeat Use opened the panel');
    assert.equal(game.nearby(),null);
    assert.match(game.message,/Supplies already searched/);
    assert.deepEqual(game.s.bag,bag);
    for(const miss of (floor===7?[-.2512,-.2212]:[-.1442,-.1242])){
      game.p.pitch=miss;
      assert.equal(game.nearby()?.act,'panel','Rim miss at '+miss);
    }
    game.p.pitch=pitch;
    const panel=game.items.find(o=>o.ix===ix&&o.act==='panel');
    assert(Math.cos(bearing(game.p,panel)-yaw)<0);
    if(game===g)game.p.pitch=0;
    else game.p.yaw=bearing(game.p,panel);
    assert.equal(game.nearby()?.act,'panel');
    game.command('use');
    assert(game.floor.open[ix]);
  }
});
