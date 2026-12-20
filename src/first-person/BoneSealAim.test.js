'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const [n,ix,name,x,y] of [
  [2,17,'North East Goblins',47.679,84.127],
  [7,4,'Xorn West',-.604,36.55]
]){
  test(name+' · read the bones, then turn back to open the seal',()=>{
    const g=new Expedition(book,null,()=>.5);
    for(let floor=2;floor<=n;floor++){g.floor.lever=true;g.travel(floor);}
    g.s.ix=ix;
    for(const foe of g.floor.foes[ix]||[])foe.hp=0;
    g.cleanup();
    assert.equal(g.room.name,name);
    const pile=g.area.props.find(o=>o.name==='Bones'),seal=g.area.secret;
    Object.assign(g.p,{x,y,pitch:-.4});
    g.p.yaw=bearing(g.p,pile);
    assert(g.world.free(x,y,.29)&&g.canReachProp(pile));
    assert(dist(g.p,seal)<.96&&Math.cos(g.p.yaw-bearing(g.p,seal))<0);
    assert.equal(g.nearby()?.act,'remains');
    const before=JSON.stringify(g.s);
    g.command('use');
    assert.equal(g.fx.remains?.ix,ix);
    assert.equal(g.fx.remains.open,false);
    assert.equal(JSON.stringify(g.s),before);

    g.p.yaw=bearing(g.p,seal);
    assert.equal(g.nearby()?.act,'panel');
    g.command('use');
    assert.equal(g.floor.open[ix],true);
    assert(!g.floor.vaults[ix]);
    const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
    assert.equal(restored.floor.open[ix],true);
    assert(restored.items.some(o=>o.ix===ix&&o.act==='vault'));
  });
}
