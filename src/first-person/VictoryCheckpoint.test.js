'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const coarse of [false,true])test('Victory offers a confirmed return to a living checkpoint, coarse='+coarse,async()=>{
  const {game}=await boot();
  const slot=id+'.checkpoint';
  const live=JSON.stringify({...game.s,days:7});
  const ending=JSON.stringify({...game.s,days:9,won:true});
  const data=new Map([[id,ending],[slot,live]]);
  const h=await boot({coarse,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
  const modal=h.elements.modal;
  const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  assert.match(modal.innerHTML,/data-cmd="load"/);
  click('load');
  assert.match(modal.innerHTML,/completed expedition/);
  click('close');
  assert.equal(modal.className,'won');
  assert.equal(data.get(id),ending);
  click('load');
  data.set(slot,JSON.stringify({...game.s,days:8}));
  click('restore');
  assert.equal(modal.className,'checkpointChanged');
  assert.doesNotMatch(modal.innerHTML,/data-cmd="menu"/);
  click('close');
  assert.equal(modal.className,'won');
  assert.equal(data.get(id),ending);
  data.delete(slot);
  click('load');
  assert.equal(modal.className,'checkpointChanged');
  assert.doesNotMatch(modal.innerHTML,/data-cmd="restore"/);
  data.set(slot,JSON.stringify({...game.s,days:8}));
  click('close');click('load');click('restore');
  assert(!modal.open);
  assert.equal(h.game.s.days,8);
  assert(!h.game.s.won);
  assert.equal(JSON.parse(data.get(slot)).days,8);
});

test('Victory keeps the restart option when no playable checkpoint exists',async()=>{
  const {game}=await boot();
  const ending=JSON.stringify({...game.s,won:true});
  for(const slot of [null,'broken',ending,JSON.stringify({...game.s,dead:true})]){
    const h=await boot({localStorage:{getItem:k=>k===id?ending:k===id+'.checkpoint'?slot:null,setItem(){}}});
    assert.doesNotMatch(h.elements.modal.innerHTML,/data-cmd="load"/);
    assert.match(h.elements.modal.innerHTML,/data-cmd="reset"/);
  }
});

test('Victory can retry an interrupted checkpoint read without starting over',async()=>{
  const {game}=await boot();
  const ending=JSON.stringify({...game.s,won:true});
  const slot=id+'.checkpoint';
  const data=new Map([[id,ending],[slot,JSON.stringify(game.s)]]);
  let blocked=true;
  const h=await boot({localStorage:{
    getItem:k=>{
      if(k===slot&&blocked)throw Error('Interrupted read');
      return data.get(k)??null;
    },
    setItem:(k,v)=>data.set(k,v)
  }});
  const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
  const modal=h.elements.modal;
  assert.match(modal.innerHTML,/Checkpoint unavailable/);
  assert.match(modal.innerHTML,/data-cmd="checkCheckpoint"/);
  click('checkCheckpoint');
  assert.doesNotMatch(modal.innerHTML,/data-cmd="load"/);
  blocked=false;
  click('checkCheckpoint');
  assert.match(modal.innerHTML,/data-cmd="load"/);
  assert.equal(data.get(id),ending);
  click('load');
  assert.match(modal.innerHTML,/completed expedition/);
  click('restore');
  assert(!h.game.s.won);
});
