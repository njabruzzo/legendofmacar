'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
require('./SkinRat');
require('./SkinSpider');
require('./SkinWolf');
require('./Creatures');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const {animation,draw}=global.MacarCreatures;

for(const key of ['rat','wolf','spider','warg'])test(key+' backs away facing Macar without reversing total travel',()=>{
  const g=new Expedition(book,null,()=>.5);
  g.mobs=[];
  g.spawn(0,[key],false);
  const m=g.mobs[0];
  Object.assign(m,{x:g.p.x,y:g.p.y-1.2,yaw:Math.PI,cd:2,mode:'chase',resetStep:.4,travelled:.17});
  let reverse=.17;
  for(let i=0;i<5;i++){
    const old=m.travelled;
    g.think(m,.02);
    assert(m.walking&&m.moveForward<0&&m.travelled>old);
    reverse-=m.travelled-old;
    const expected={...m,travelled:reverse,backstepDistance:0};
    const phase=animation(m,0,false)[1];
    assert(Math.abs(phase-animation(expected,0,false)[1])<1e-8);
    assert.deepEqual(animation(m,0,true),['Idle',0]);
  }
  const reference={...m,travelled:reverse,backstepDistance:0};
  const actual=draw(m,0,0,false,m.yaw).data;
  const expected=draw(reference,0,0,false,m.yaw).data;
  assert(actual.every((v,i)=>Math.abs(v-expected[i])<1e-6));
  const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
  assert.deepEqual(animation(restored.floor.foes[0][0],0,false),animation(m,0,false));
});

test('A blocked wolf reset does not animate a step or retain damaged stride history',()=>{
  const g=new Expedition(book,null,()=>.5);
  g.mobs=[];g.spawn(0,['wolf'],false);
  const m=g.mobs[0];
  Object.assign(m,{x:g.p.x,y:g.p.y-1.2,yaw:Math.PI,cd:2,mode:'chase',resetStep:.4,travelled:.2});
  g.slide=()=>{};
  g.think(m,.02);
  assert(!m.walking);
  assert.equal(m.travelled,.2);
  assert.equal(m.backstepDistance,undefined);
  for(const value of [-1,.3,{toString:null},'0.1']){
    m.backstepDistance=value;
    const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
    assert.equal(restored.floor.foes[0][0].backstepDistance,undefined);
  }
});
