'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const event of ['pagehide','blur']){
  test('A stale tab cannot overwrite newer progress on '+event,async()=>{
    const data=new Map();
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const first=await boot({localStorage});
    first.listeners.pagehide({});
    const second=await boot({localStorage});
    second.game.s.days+=3;
    second.listeners.pagehide({});
    const latest=data.get(id);
    assert.equal(JSON.parse(latest).days,second.game.s.days);
    first.listeners[event]({});
    assert.equal(JSON.parse(data.get(id)).days,second.game.s.days);
    assert.equal(data.get(id),latest);
  });
}

test('A stale session can keep a checkpoint without replacing either autosave',async()=>{
  const data=new Map();
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const h=await boot({localStorage});
  const latest=JSON.stringify({...h.game.s,days:42});
  data.set(id,latest);
  data.set(id+'.safe',latest);
  h.listeners.blur({});
  assert(Object.values(h.elements).some(e=>e.innerHTML?.includes('another tab changed')));
  h.listeners.click({target:{closest:()=>({dataset:{cmd:'save'}})},detail:1});
  assert.equal(JSON.parse(data.get(id+'.checkpoint')).days,h.game.s.days);
  h.listeners.pagehide({});
  assert.equal(data.get(id),latest);
  assert.equal(data.get(id+'.safe'),latest);
});

test('Failed reset cannot leave future autosaves unguarded',async()=>{
  const data=new Map();
  let blocked=false;
  const localStorage={getItem:k=>data.get(k)??null,setItem(k,v){
    if(blocked&&k===id)throw Error('quota');
    data.set(k,v);
  }};
  const h=await boot({localStorage});
  h.game.s.days=9;
  h.listeners.pagehide({});
  blocked=true;
  h.listeners.click({target:{closest:()=>({dataset:{cmd:'reset'}})},detail:1});
  h.listeners.click({target:{closest:()=>({dataset:{cmd:'fresh'}})},detail:1});
  assert.equal(h.game.s.days,1);
  blocked=false;
  const latest=JSON.stringify({...h.game.s,days:17});
  data.set(id,latest);
  h.listeners.pagehide({});
  assert.equal(JSON.parse(data.get(id)).days,17);
});

test('A stale tab offers checkpoint recovery only once storage is readable',async()=>{
  const data=new Map();
  let blocked=false;
  const h=await boot({localStorage:{
    getItem(key){
      if(blocked&&key===id+'.checkpoint')throw Error('unavailable');
      return data.get(key)??null;
    },
    setItem:(key,value)=>data.set(key,value)
  }});
  const latest=JSON.stringify({...h.game.s,days:42});
  data.set(id,latest);
  blocked=true;
  h.listeners.blur({});
  const menu=()=>h.elements.modal.innerHTML;
  assert.match(menu(),/another tab changed/);
  assert.match(menu(),/Checkpoint unavailable/);
  assert.doesNotMatch(menu(),/save a checkpoint to keep/);
  blocked=false;
  const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
  click('close');click('menu');
  assert.match(menu(),/save a checkpoint to keep/);
  click('save');
  assert.equal(JSON.parse(data.get(id+'.checkpoint')).days,h.game.s.days);
  assert.equal(data.get(id),latest);
});

test('An unavailable checkpoint does not hide a failed autosave',async()=>{
  const data=new Map();
  let blocked=false;
  const h=await boot({localStorage:{
    getItem(key){
      if(blocked&&key===id+'.checkpoint')throw Error('unavailable');
      return data.get(key)??null;
    },
    setItem(key,value){
      if(blocked&&key===id)throw Error('quota');
      data.set(key,value);
    }
  }});
  h.game.s.days=7;
  blocked=true;
  h.listeners.blur({});
  assert.match(h.elements.modal.innerHTML,/Automatic saving failed/);
  assert.match(h.elements.modal.innerHTML,/Checkpoint unavailable/);
  assert.doesNotMatch(h.elements.modal.innerHTML,/Try Save checkpoint/);
  blocked=false;
  h.listeners.click({target:{closest:()=>({dataset:{cmd:'close'}})},detail:0});
  h.listeners.blur({});
  assert.equal(JSON.parse(data.get(id)).days,7);
  assert.match(h.elements.modal.innerHTML,/Progress saves automatically/);
});
