'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function fieldForge(x,y,bowl=false){
  const g=new Expedition(book,null,()=>.5);
  for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=7;
  g.s.focus=1;
  Object.assign(g.p,{x,y,pitch:-.1});
  const target=bowl?g.area.props.find(o=>o.brazier&&o.x>0):g.area.crystals.find(c=>c.x<0);
  g.p.yaw=bearing(g.p,target);
  const forge=g.items.find(o=>o.act==='forge'&&o.ix===7);
  assert(g.world.free(x,y,.29)&&g.world.clear(g.p,forge));
  assert(g.aimedDistantProp(target,bowl?4:Infinity));
  assert(bowl?g.aimedAtBowl(target,0):g.sightsStone(target,0,0,1.5));
  return {g,forge};
}

function opens(g){
  assert.equal(g.nearby()?.act,'forge');
  g.command('use');
  assert.equal(g.fx.panel,'forge');
}

function waits(g){
  assert.equal(g.nearby(),null);
  g.command('use');
  assert(!g.fx.panel);
  assert.equal(g.s.focus,1);
  assert.deepEqual(g.floor.searched,[]);
}

test('IX · looking down at the west crystal beside the forge leaves crafting closed',()=>{
  const {g,forge}=fieldForge(.78,30.45);
  assert(dist(g.p,forge)<.96);
  waits(g);
});

test('IX · level Use beside the forge still opens crafting',()=>{
  const {g}=fieldForge(.78,30.45);
  g.p.pitch=0;
  opens(g);
});

test('IX · direct forge aim still opens crafting',()=>{
  const {g,forge}=fieldForge(.78,30.45);
  g.p.yaw=bearing(g.p,forge);
  opens(g);
});

test('IX · the forge card edge in front of the west crystal keeps crafting',()=>{
  const {g,forge}=fieldForge(1.88,30.55);
  const side=dist(g.p,forge)*Math.abs(Math.sin(bearing(g.p,forge)-g.p.yaw));
  assert(side>.65&&side<forge.h/2);
  opens(g);
});

test('IX · looking down at the distant charged east bowl leaves crafting closed',()=>{
  waits(fieldForge(-.02,31.45,true).g);
});

for(const state of ['spent','full']){
  test('IX · keep forge Use when the east bowl cannot refill Focus · '+state,()=>{
    const {g}=fieldForge(-.02,31.45,true);
    if(state==='spent')(g.floor.spentBraziers??={})[7]=true;
    else g.s.focus=3;
    opens(g);
  });
}
