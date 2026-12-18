'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
require('./Figures');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const size of [Number.MAX_VALUE,Number.MIN_VALUE,1.7]){
  test('Restore a visible foe with finite geometry from size '+size,()=>{
    const g=new Expedition(book,null,()=>.5);
    const m=g.mobs.find(a=>a.hp>0);
    const index=g.floor.foes[m.ix].indexOf(m);
    const expected=size===1.7?size:m.size;
    m.size=size;
    g.floor.remains=[{art:'orc',x:m.x,y:m.y,size}];
    const loaded=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
    const actor=loaded.floor.foes[m.ix][index];
    for(const low of [false,true]){
      const parts=globalThis.MacarFigures.draw({...actor,art:'orc'},0,1,false,0,low);
      assert(parts.length&&parts.every(part=>part.data.every(Number.isFinite)));
    }
    assert.equal(actor.size,expected);
    assert.equal(loaded.corpses.length,size===1.7?1:0);
    assert.equal(loaded.floor.remains[0].size,size);
  });
}
