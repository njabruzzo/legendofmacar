'use strict';
const assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(__dirname+'/Play.js','utf8');
assert(src.includes("' ':'dodge'"));
const inputs=src.match(/function inputs\(consumeTaps=false\)[\s\S]*?\n  }/)[0];
const dispatch=src.match(/if\(cmd==='dodge'\)\{\s+const direction=[\s\S]*?\n    }/)[0];
const read=new Function('duel','held',`
  const cmd='dodge',pad={side:0,forward:0},mouse={},stickSprints=()=>false,sneakHeld=()=>false;
  let arg;
  ${inputs}
  ${dispatch}
  return arg;
`);
for(const [keys,side,forward] of [['',1,0],['a',-1,0],['d',1,0],['w',0,1],['s',0,-1]]){
 const v=read(true,new Set(keys));assert.deepEqual([v.side,v.forward],[side,forward]);
}
const idle=read(false,new Set());assert.deepEqual([idle.side,idle.forward],[0,0]);
module.exports=read;
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
for(const [keys,sign] of [['',1],['a',-1],['d',1]]){
 const g=new Expedition(book,null,()=>.6);
 const foe=g.mobs.find(m=>m.key==='fangedSkeleton');
 g.s.ix=foe.ix;g.mobs=[foe];g.startChapelDuel(foe);
 const x=foe.x,y=foe.y+1.8;
 Object.assign(g.p,{x,y,yaw:0});g.locked=foe;
 g.command('dodge',read(true,new Set(keys)));
 assert(g.timers.evade>0);
 for(let i=0;i<10;i++)g.tick(.02,{});
 assert((g.p.x-x)*sign>.1&&Math.abs(g.p.y-y)<.001);
}
