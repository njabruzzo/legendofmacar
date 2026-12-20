'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function fieldForge(){
  const g=new Expedition(book,null,()=>.5);
  for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=7;
  const tools=g.area.tools,forge=g.items.find(o=>o.act==='forge');
  Object.assign(g.p,{x:1.68,y:30.9,pitch:-.65});
  g.p.yaw=bearing(g.p,tools);
  g.tick(.05);
  assert.equal(g.room.name,'Field Forge');
  assert(g.world.free(g.p.x,g.p.y,.29)&&g.canReachProp(tools));
  assert(dist(g.p,forge)<.96&&Math.cos(g.p.yaw-bearing(g.p,forge))<0);
  return {g,tools,forge};
}

test('Floor IX · facing the forge leaves the tools unsearched',()=>{
  const {g,forge}=fieldForge();
  const before={...g.s.bag};
  g.p.yaw=bearing(g.p,forge);
  assert.equal(g.nearby()?.act,'forge');
  g.command('use');
  assert.equal(g.fx.panel,'forge');
  assert.deepEqual(g.floor.searched,[]);
  assert.deepEqual(g.s.bag,before);
});

test('Floor IX · search the tools once, then fall back to the forge even after reload',()=>{
  const {g,tools}=fieldForge();
  g.p.yaw+=.2;
  assert.equal(g.nearby()?.act,'forge');
  g.p.yaw=bearing(g.p,tools);
  assert.equal(g.nearby()?.act,'tools');
  const gold=g.s.bag.gp;
  g.command('use');
  assert(!g.fx.panel);
  assert.deepEqual(g.floor.searched,[7]);
  assert.equal(g.s.bag.gp,gold+14);
  const loot={...g.s.bag};
  for(const game of [g,new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5)]){
    assert(game.canReachProp(game.area.tools));
    assert.equal(game.nearby()?.act,'forge');
    game.command('use');
    assert.equal(game.fx.panel,'forge');
    assert.deepEqual(game.floor.searched,[7]);
    assert.deepEqual(game.s.bag,loot);
  }
});
