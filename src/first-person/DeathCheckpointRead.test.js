'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('Retry a failed checkpoint read from the death screen without replacing the expedition',async()=>{
  const id='legendofmacar.underworld.book1.v2',cp=id+'.checkpoint';
  const {game}=await boot();
  const data=new Map([[cp,JSON.stringify(game.s)]]);
  game.s.party[0].hp=0;
  game.s.dead=true;
  data.set(id,JSON.stringify(game.s));
  let blocked=true;
  const h=await boot({localStorage:{
    getItem:k=>{
      if(k===cp&&blocked)throw Error('Interrupted read');
      return data.get(k)??null;
    },
    setItem:(k,v)=>data.set(k,v)
  }});
  const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
  const before=new Map(data);
  for(let i=0;i<2;i++){
    assert.equal(h.elements.modal.className,'dead');
    assert.match(h.elements.modal.innerHTML,/Checkpoint unavailable/);
    assert.match(h.elements.modal.innerHTML,/data-cmd="checkCheckpoint"/);
    assert.doesNotMatch(h.elements.modal.innerHTML,/data-cmd="restore"/);
    if(i===1)blocked=false;
    click('checkCheckpoint');
    assert.deepEqual(data,before);
    assert(h.game.s.dead);
  }
  assert.match(h.elements.modal.innerHTML,/data-cmd="restore"/);
  assert.doesNotMatch(h.elements.modal.innerHTML,/Checkpoint unavailable/);
  click('restore');
  assert(!h.game.s.dead);
  assert.equal(data.get(cp),before.get(cp));
});

test('Load confirmation identifies the checkpoint room and combat state before replacement',async()=>{
  const {game}=await boot();
  const primary=JSON.stringify(game.s);
  const saved=game.s;
  delete saved.eye;
  saved.ix=1;
  saved.party[0].hp=17;
  saved.combat={round:1};
  const raw=JSON.stringify(saved);
  const h=await boot({localStorage:{getItem:k=>k.endsWith('.checkpoint')?raw:k.endsWith('.v2')?primary:null,setItem(){}}});
  const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
  click('menu');click('load');
  assert.match(h.elements.modal.innerHTML,/Floor I/);
  assert.match(h.elements.modal.innerHTML,/The Cave-In/);
  assert.match(h.elements.modal.innerHTML,/17 HP · In combat/);
  click('close');
  assert.equal(h.game.s.ix,0);
  assert.equal(h.game.s.party[0].hp,42);
});

test('Death screen previews the manual checkpoint before a one-click restore',async()=>{
  const id='legendofmacar.underworld.book1.v2',cp=id+'.checkpoint';
  const {game}=await boot();
  const fallen=structuredClone(game.s);
  fallen.dead=true;
  fallen.party[0].hp=0;
  const saved=game.s;
  delete saved.eye;
  saved.ix=1;
  saved.party[0].hp=17;
  saved.combat={round:1};
  const data=new Map([[id,JSON.stringify(fallen)],[cp,JSON.stringify(saved)]]);
  const before=new Map(data);
  const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
  assert.equal(h.elements.modal.className,'dead');
  const html=h.elements.modal.innerHTML;
  assert.match(html,/Checkpoint · Floor I/);
  assert.match(html,/The Cave-In/);
  assert.match(html,/17 HP · In combat/);
  assert.deepEqual(data,before);
  assert(h.game.s.dead);
});
