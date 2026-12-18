'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const dead of [true,false]){
  test('An invalid embedded retry cannot borrow a different expedition on '+(dead?'defeat':'combat reload'),async()=>{
    const {game}=await boot();
    const backup=JSON.stringify({...game.s,days:30});
    const saved={...game.s,days:12,dead,combat:{round:3},_retry:{kind:'beforeFight',state:null}};
    if(dead)saved.party[0].hp=0;
    const data=new Map([[id,JSON.stringify(saved)],[id+'.safe',backup]]);
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const h=await boot({localStorage});
    h.game.s.dead=true;
    h.game.s.party[0].hp=0;
    h.listeners.pagehide({});
    const restored=await boot({localStorage});
    const html=restored.elements.modal.innerHTML;
    if(dead)assert.doesNotMatch(html,/data-cmd="retry"/);
    else assert.match(html,/Retry checkpoint/);
    restored.listeners.click({target:{closest:()=>({dataset:{cmd:'retry'}})},detail:1});
    assert.equal(restored.game.s.days,12);
    assert.equal(restored.game.s.dead,dead);
  });
}
