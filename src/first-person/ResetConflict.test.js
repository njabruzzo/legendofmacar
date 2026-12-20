'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const slot of [id,id+'.safe']){
  test('New expedition confirmation protects a changed '+slot,async()=>{
    const data=new Map();
    const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
    const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    h.game.s.days=9;
    h.frame(3000);
    click('menu');click('reset');
    const newer=JSON.stringify({...h.game.s,days:27});
    data.set(slot,newer);
    const before=new Map(data);
    click('fresh');
    assert.equal(h.game.s.days,9);
    assert.match(h.elements.modal.innerHTML,/changed/i);
    h.listeners.pagehide({});
    assert.deepEqual(data,before);
    click('close');click('menu');click('reset');click('fresh');
    assert.equal(h.game.s.days,1);
    assert.equal(JSON.parse(data.get(slot)).days,1);
  });
}

test('This tab can save on blur while confirmation stays open',async()=>{
  const data=new Map();
  const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
  const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  h.game.s.days=9;
  click('menu');click('reset');
  h.listeners.blur();
  assert.equal(JSON.parse(data.get(id)).days,9);
  click('fresh');
  assert.equal(h.game.s.days,1);
  assert.equal(JSON.parse(data.get(id)).days,1);
});

test('A delayed confirmation after cancellation cannot replace the expedition',async()=>{
  const data=new Map();
  const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
  const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  h.game.s.days=9;
  h.listeners.pagehide({});
  click('menu');click('reset');click('close');
  const before=new Map(data);
  click('fresh');
  assert.equal(h.game.s.days,9);
  assert.deepEqual(data,before);
});

for(const slot of [id,id+'.safe'])test('Reset warns before replacing unread progress in '+slot,async()=>{
  const data=new Map();
  let unavailable=false;
  const h=await boot({localStorage:{
    getItem(key){
      if(unavailable&&key===slot)throw Error('storage offline');
      return data.get(key)??null;
    },
    setItem:(key,value)=>data.set(key,value)
  }});
  h.game.s.days=9;
  h.frame(3000);
  const before=new Map(data);
  const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  unavailable=true;
  click('menu');click('reset');
  assert.match(h.elements.modal.innerHTML,/could not be read/);
  assert.match(h.elements.modal.innerHTML,/manual checkpoint intact/);
  click('close');
  assert.deepEqual(data,before);
  unavailable=false;
  click('menu');click('reset');
  assert.doesNotMatch(h.elements.modal.innerHTML,/could not be read/);
});

test('Reset identifies newer progress saved before confirmation opens',async()=>{
  const data=new Map();
  const localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
  const first=await boot({localStorage});
  first.game.s.days=4;
  first.listeners.pagehide({});
  const second=await boot({localStorage});
  const click=cmd=>first.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  click('menu');
  second.game.s.days=19;
  second.listeners.pagehide({});
  const before=new Map(data);
  click('reset');
  assert.match(first.elements.modal.innerHTML,/saved expedition differs from this session/);
  assert.match(first.elements.modal.innerHTML,/manual checkpoint intact/);
  click('close');
  first.listeners.pagehide({});
  assert.deepEqual(data,before);
  const current=await boot({localStorage});
  current.listeners.click({target:{closest:()=>({dataset:{cmd:'reset'}})},detail:1});
  assert.doesNotMatch(current.elements.modal.innerHTML,/differs from this session/);
});
