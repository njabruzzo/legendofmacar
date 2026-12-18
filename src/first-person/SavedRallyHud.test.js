'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const value of [{toString:null},6]){
  test('An orc outside the rally floor resumes without stale Bless or roar '+JSON.stringify(value),async()=>{
    const {game:g}=await boot();
    g.spawn(0,['orc'],false);
    const [orc]=g.floor.foes[0];
    Object.assign(orc,{x:g.p.x,y:g.p.y-2,mode:'chase',blessed:value,roar:value,blessCast:value});
    g.s.combat={round:1};
    const data=new Map([[id,JSON.stringify(g.s)]]);
    const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
    h.frame(75);
    assert.doesNotMatch(h.elements.hint.innerHTML||'',/Bless/);
    h.listeners.pagehide({});
    const [saved]=JSON.parse(data.get(id)).floors[1].foes[0];
    assert.equal(saved.hp,orc.hp);
    for(const field of ['blessed','roar','blessCast'])assert.ok(!saved[field]);
  });
}
