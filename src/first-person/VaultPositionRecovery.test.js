'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');


test('A looted vault keeps its passage and saved position when the seal map is lost',()=>{
  const g=new Expedition(book,null,()=>.5);
  g.floor.open[0]=true;
  g.refresh();
  const chest=g.items.find(o=>o.ix===0&&o.act==='vault');
  const {x,y}=chest;
  Object.assign(g.p,{x,y});
  assert(g.world.free(x,y));
  g.floor.vaults[0]=true;
  delete g.floor.open;
  const h=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
  assert.deepEqual([h.p.x,h.p.y],[x,y]);
  assert.equal(h.floor.open[0],true);
  assert(!h.items.some(o=>o.ix===0&&['panel','vault'].includes(o.act)));
});

test('Unreadable seal flags cannot unlock an unclaimed chest',()=>{
  for(const value of ['unknown',{},[],2]){
    const g=new Expedition(book,null,()=>.5);
    g.floor.open[0]=value;
    const h=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
    assert(h.items.some(o=>o.ix===0&&o.act==='panel'));
    assert(!h.items.some(o=>o.ix===0&&o.act==='vault'));
  }
});