'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');


for(let rune=0;rune<=4;rune++){
  test('Rune '+rune+' resolves its target set once',()=>{
    const g=new Expedition(book,null,()=>.5);
    g.mobs=[];
    g.spawn(0,['orc','orc','orc','orc'],false);
    const {x,y}=g.p;
    for(const [i,m] of g.mobs.entries())
      Object.assign(m,{x:x+[1,-1,2,0][i],y:y-2,hp:100,max:100});
    for(const hero of g.s.party)hero.up=true;
    g.s.party[0].hp--;
    const aim=g.aim.bind(g);
    let calls=0;
    g.aim=(...args)=>{calls++;return aim(...args);};
    const focus=g.s.focus;
    g.strike(rune);
    assert.equal(g.s.focus,focus-1);
    const hit=rune===1?[3]:rune<3?[3,0,1]:[];
    assert.deepEqual(g.mobs.map(m=>m.hp<100),[0,1,2,3].map(i=>hit.includes(i)));
    assert.equal(calls,hit.length?1:0);
  });
}