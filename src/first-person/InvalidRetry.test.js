'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const source of ['invalid','legacy','beforeFight','checkpoint'])for(const dead of [true,false]){
  test('Retry rejects '+source+' history from another expedition on '+(dead?'defeat':'combat reload'),async()=>{
    const {game}=await boot();
    const backup=JSON.stringify({...game.s,days:30});
    const saved={...game.s,days:12,dead,combat:{round:3},_retry:{kind:'beforeFight',state:null}};
    if(source==='legacy')delete saved._retry;
    else if(source!=='invalid')saved._retry={kind:source,state:JSON.parse(backup)};
    if(dead)saved.party[0].hp=0;
    const data=new Map([[id,JSON.stringify(saved)],[id+'.safe',backup]]);
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const h=await boot({localStorage});
    h.game.s.dead=true;
    h.game.s.party[0].hp=0;
    h.listeners.pagehide({});
    if(source==='legacy')assert.equal(data.get(id+'.safe.recovery'),backup);
    if(source==='beforeFight'||source==='checkpoint')assert.equal(data.get(id+'.recovery'),JSON.stringify(saved));
    const restored=await boot({localStorage});
    const html=restored.elements.modal.innerHTML;
    if(dead)assert.doesNotMatch(html,/data-cmd="retry"/);
    else assert.match(html,/Retry checkpoint/);
    restored.listeners.click({target:{closest:()=>({dataset:{cmd:'retry'}})},detail:1});
    assert.equal(restored.game.s.days,12);
    assert.equal(restored.game.s.dead,dead);
  });
}

for(const days of [12,' 013 ',undefined,'damaged']){
  test('A usable retry survives when the day is '+days,async()=>{
    const {game}=await boot();
    const prior=JSON.stringify({...game.s,days:12});
    const saved={...game.s,days,dead:true,combat:{round:3}};
    saved.party[0].hp=0;
    const data=new Map([[id,JSON.stringify(saved)],[id+'.safe',prior]]);
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const first=await boot({localStorage});
    first.listeners.pagehide({});
    const h=await boot({localStorage});
    assert.match(h.elements.modal.innerHTML,/data-cmd="retry"/);
    h.listeners.click({target:{closest:()=>({dataset:{cmd:'retry'}})},detail:1});
    assert.equal(h.game.s.days,12);
    assert.equal(h.game.s.dead,false);
  });
}

for(const blocked of ['full','occupied']){
  test('A '+blocked+' archive keeps the original primary intact',async()=>{
    const {game}=await boot();
    const state={...game.s,days:15};
    const raw=JSON.stringify({...game.s,days:3,combat:{round:2},_retry:{kind:'beforeFight',state}});
    const data=new Map([[id,raw]]);
    if(blocked==='occupied')data.set(id+'.recovery','prior');
    const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem(k,v){
      if(k===id+'.recovery')throw Error('full');
      data.set(k,v);
    }}});
    h.listeners.pagehide({});
    assert.equal(data.get(id),raw);
    if(blocked==='occupied')assert.equal(data.get(id+'.recovery'),'prior');
  });
}
