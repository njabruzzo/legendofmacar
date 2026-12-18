'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';
for(const hp of [0,-2]){
  test('A restored '+hp+' HP primary cannot replace the living fallback',async()=>{
    const {game}=await boot();
    game.s.days=8;
    const safe=JSON.stringify(game.s);
    game.s.party[0].hp=hp;
    const data=new Map([[id,JSON.stringify(game.s)],[id+'.safe',safe]]);
    const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
    h.frame(3000);
    assert.equal(data.get(id+'.safe'),safe);
    assert.equal(h.elements.modal.className,'dead');
    h.listeners.click({target:{closest:()=>({dataset:{cmd:'retry'}})},detail:1});
    assert.equal(h.game.s.days,8);
    assert(h.game.s.party[0].hp>0);
  });
}
for(const end of ['dead','won']){
  test('Manual '+end+' checkpoint opens its end screen immediately',async()=>{
    const data=new Map();
    const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
    data.set(id+'.checkpoint',JSON.stringify({...h.game.s,[end]:true}));
    const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    click('menu');click('load');click('restore');
    assert(h.elements.modal.open);
    assert.equal(h.elements.modal.className,end);
  });
}
