'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('A checkpoint retains Pordum after pagehide interrupts awakening with autosave paused',async()=>{
  const id='legendofmacar.underworld.book1.v2',checkpoint=id+'.checkpoint';
  const {game}=await boot();
  const original=new Map([[id,'{"steps":13,'],[id+'.recovery','previous recovery'],
    [id+'.safe',JSON.stringify({...game.s,days:42})],[checkpoint,JSON.stringify({...game.s,days:7})]]);
  const data=new Map(original);
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const click=(h,cmd)=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
  const h=await boot({coarse:true,localStorage});
  assert.equal(h.game.s.days,42);
  assert.match(h.elements.notice.className,/\barrival\b/);
  assert.match(h.elements.notice.innerHTML,/Autosave is paused/);
  click(h,'use');
  assert.equal(h.game.revivals.length,1);
  h.listeners.pagehide({persisted:true});
  assert.deepEqual(data,original,'neither recruitment nor leaving can replace protected progress');
  assert.match(h.elements.modal.innerHTML,/Save a checkpoint/);
  click(h,'save');
  const saved=data.get(checkpoint);
  assert.notEqual(saved,original.get(checkpoint));

  const resumed=await boot({coarse:true,localStorage});
  assert.equal(resumed.game.allies,0,'the original safe backup still has priority');
  click(resumed,'menu');click(resumed,'load');click(resumed,'restore');
  assert.equal(resumed.elements.notice.hidden,false);
  assert.match(resumed.elements.notice.innerHTML,/Checkpoint loaded\. Autosave is still paused/);
  assert.equal(resumed.game.allies,1);
  assert.equal(resumed.game.s.xp,game.s.xp+250);
  assert.ok(resumed.game.canChooseRing);
  assert.equal(resumed.game.revivals.length,0);
  resumed.listeners.pagehide({});
  assert.deepEqual(data,new Map([...original,[checkpoint,saved]]));
});

test('A legacy combat checkpoint without steps shows the recovery warning outside the arrival layout',async()=>{
  const id='legendofmacar.underworld.book1.v2';
  const {game}=await boot();
  game.spawn(0,['orc'],false);
  game.alert(0);
  const state=game.combatSnapshot();
  delete state.steps;
  const data=new Map([[id,'broken'],[id+'.recovery','older'],[id+'.checkpoint',JSON.stringify(state)]]);
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const {elements}=await boot({coarse:true,localStorage});
  assert.match(elements.game.className,/\bbattle\b/);
  assert.equal(elements.notice.hidden,false);
  assert.match(elements.notice.innerHTML,/Autosave is paused/);
  assert.doesNotMatch(elements.notice.className,/\barrival\b/);
});
