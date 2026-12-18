'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2',cp=id+'.checkpoint';
for(const failure of ['changed','missing','unavailable','invalid']){
  test('Protect the active expedition when the checkpoint is '+failure,async()=>{
    const data=new Map();
    let blocked=false;
    const h=await boot({localStorage:{
      getItem:k=>{
        if(k===cp&&blocked)throw Error('storage interrupted');
        return data.get(k)??null;
      },
      setItem:(k,v)=>data.set(k,v)
    }});
    const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
    const active=h.game;
    const save=xp=>data.set(cp,JSON.stringify({...active.s,xp}));
    save(5000);
    click('menu');
    if(failure==='invalid')data.set(cp,'{');
    click('load');
    if(failure==='changed')save(6000);
    if(failure==='missing')data.delete(cp);
    if(failure==='unavailable')blocked=true;
    const before=new Map(data);
    click('restore');
    assert.strictEqual(h.game,active);
    assert.deepEqual(data,before);
    assert.match(h.elements.modal.innerHTML,/Checkpoint not loaded/);
    assert.match(h.elements.modal.innerHTML,/current expedition is unchanged/);
    blocked=false;
    save(7000);
    click('menu');click('load');click('restore');
    assert.equal(h.game.s.xp,7000);
    assert.equal(h.elements.modal.open,false);
  });
}

test('A changed checkpoint returns a fallen player to retry options',async()=>{
  const {game}=await boot();
  const data=new Map([[cp,JSON.stringify(game.s)]]);
  game.s.party[0].hp=0;
  game.s.dead=true;
  data.set(id,JSON.stringify(game.s));
  const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
  const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
  assert.equal(h.elements.modal.className,'dead');
  const changed=JSON.stringify({...JSON.parse(data.get(cp)),xp:6100});
  data.set(cp,changed);
  click('restore');
  assert.equal(h.elements.modal.className,'checkpointChanged');
  assert.doesNotMatch(h.elements.modal.innerHTML,/data-cmd="menu"/);
  click('close');
  assert.equal(h.elements.modal.className,'dead');
  assert.equal(data.get(cp),changed);
  click('restore');
  assert.equal(h.game.s.xp,6100);
  assert(!h.game.s.dead);
});

for(const failure of ['missing','unavailable','invalid']){
  test('Skip confirmation when checkpoint becomes '+failure+' before preview',async()=>{
    const data=new Map();
    let blocked=false;
    const h=await boot({localStorage:{
      getItem(key){
        if(key===cp&&blocked)throw Error('storage unavailable');
        return data.get(key)??null;
      },
      setItem:(key,value)=>data.set(key,value)
    }});
    const active=h.game;
    const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
    const saved=JSON.stringify({...active.s,xp:6200});
    data.set(cp,saved);
    click('menu');
    if(failure==='missing')data.delete(cp);
    if(failure==='invalid')data.set(cp,'{');
    blocked=failure==='unavailable';
    const before=new Map(data);
    click('load');
    assert.equal(h.elements.modal.className,'checkpointChanged');
    assert.doesNotMatch(h.elements.modal.innerHTML,/data-cmd="restore"/);
    assert.match(h.elements.modal.innerHTML,/Check again/);
    assert.strictEqual(h.game,active);
    assert.deepEqual(data,before);
    blocked=false;
    data.set(cp,saved);
    click('menu');click('load');click('restore');
    assert.equal(h.game.s.xp,6200);
  });
}

for(const raw of ['{','null','{}','',null])test('Menu distinguishes damaged checkpoint from empty slot '+JSON.stringify(raw),async()=>{
  const data=new Map(raw===null?[]:[[cp,raw]]);
  const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
  const before=new Map(data);
  h.listeners.click({target:{closest:()=>({dataset:{cmd:'menu'}})},detail:0});
  const html=h.elements.modal.innerHTML;
  assert.equal(html.includes('Saving will replace the unreadable checkpoint.'),raw!==null);
  assert.match(html,/data-cmd="load"[^>]*disabled/);
  assert.deepEqual(data,before);
});
