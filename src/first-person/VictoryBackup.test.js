'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

test('Loading a completed checkpoint keeps the last playable fallback',async()=>{
  const data=new Map();
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const h=await boot({localStorage});
  h.game.s.days=11;
  h.frame(3000);
  const safe=data.get(id+'.safe');
  assert.equal(JSON.parse(safe).days,11);
  data.set(id+'.checkpoint',JSON.stringify({...h.game.s,won:true,days:12}));
  const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  click('menu');click('load');click('restore');
  assert.equal(JSON.parse(data.get(id)).won,true);
  assert.equal(data.get(id+'.safe'),safe);
  data.set(id,'broken');
  const recovered=await boot({localStorage});
  assert.equal(recovered.game.s.days,11);
  assert(!recovered.game.s.won);
  assert.equal(JSON.parse(data.get(id+'.checkpoint')).days,12);
});
