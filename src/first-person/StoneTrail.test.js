'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
global.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
const {Expedition,bearing,dist}=MacarWorld;
const book=require('../campaign/maps/campaign-levels.json');

function faceCrystal(g,c,side){
  for(const r of [1.8,1.4,1,.7,2.2,.4])for(let i=-18;i<=18;i++){
    const angle=i*Math.PI/36;
    const p={x:c.x-side*r*Math.cos(angle),y:c.y+r*Math.sin(angle)};
    if(!g.world.free(p.x,p.y,.29))continue;
    Object.assign(g.p,p,{yaw:bearing(p,c),pitch:-.28});
    const item=g.nearby();
    if(item?.act==='stone'&&dist(item,c)<.01)return true;
  }
  return false;
}

test('Every lit crystal can be sounded without taking loot or replacing a marker',()=>{
  const g=new Expedition(book,null,()=>.7);
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.lever=true;g.travel(n);}
    g.mobs=[];g.s.combat=null;g.floor.cleared=g.rooms.map(r=>r.ix);g.refresh();
    const lights=MacarStone.build(g).lights.filter(l=>l.h===.61);
    assert(lights.length>0);
    let used=0;
    for(const a of g.world.areas)for(const c of a.crystals||[]){
      const side=Math.sign(c.x-a.x);
      assert(lights.some(l=>dist(l,{x:c.x-side*.25,y:c.y})<1e-7));
      g.s.ix=a.ix;
      assert(faceCrystal(g,c,side),'Floor '+n+', room '+a.ix);
      g.floor.pin=1;
      const saved=JSON.stringify(g.s);
      g.command('use');
      assert.deepEqual(g.fx.stone,g.stoneClue());
      assert.equal(JSON.stringify(g.s),saved);
      used++;
    }
    assert.equal(used,lights.length);
  }
});

test('The vein leads to loose earth, then unsearched supplies, then silence',()=>{
  const g=new Expedition(book,null,()=>.7);
  for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
  const ore=g.items.find(o=>o.act==='ore');
  assert.deepEqual(g.stoneClue(),{ix:ore.ix,kind:'ore'});
  g.floor.looted.push(ore.ix);g.refresh();
  const dig=g.items.find(o=>o.act==='dig');
  assert.deepEqual(g.stoneClue(),{ix:dig.ix,kind:'dig'});
  g.floor.dig=3;g.refresh();
  const store=g.stoneClue();
  assert.equal(store.kind,'supplies');
  assert(Number.isInteger(store.ix));
  g.floor.searched=g.rooms.map(r=>r.ix);
  assert.equal(g.stoneClue().ix,null);
});
