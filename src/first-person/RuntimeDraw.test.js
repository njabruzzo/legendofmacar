'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const phase of ['render','adapt','resize'])test('A failed '+phase+' pauses play until graphics retry and deliberate resume',async()=>{
  const errors=[];
  const {game,elements,frame,listeners,view}=await boot({audio:{console:{error:e=>errors.push(e)}}});
  const {modal}=elements;
  let markup='';
  modal.querySelector=selector=>selector==='#dialog-title'?{
    insertAdjacentHTML(position,html){markup=html;}
  }:null;
  frame();frame();
  const original=view[phase],fault=Error('Device unavailable');
  view[phase]=()=>{throw fault;};
  if(phase==='resize')listeners.resize();
  else frame();
  const stopped=game.time;
  assert(modal.open);
  assert.match(markup,/Retry graphics/);
  assert.deepEqual(errors,[fault]);
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  click('close');
  frame();frame();
  assert.equal(game.time,stopped);
  view[phase]=original;
  click('retryGraphics');
  frame();frame();
  assert.equal(game.time,stopped);
  click('close');
  frame();frame();
  assert(game.time>stopped);
});

for(const end of ['dead','won'])test('Retry graphics stays available when loading a '+end+' checkpoint',async()=>{
  const data=new Map();
  const h=await boot({audio:{console:{error(){}}},localStorage:{
    getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)
  }});
  data.set('legendofmacar.underworld.book1.v2.checkpoint',JSON.stringify({...h.game.s,[end]:true}));
  const modal=h.elements.modal;
  const focused=[];
  const retry={focus(){focused.push('retryGraphics');}};
  const title={
    focus(){focused.push('title');},
    insertAdjacentHTML(position,html){modal.innerHTML+=html;}
  };
  modal.querySelector=selector=>selector==='#dialog-title'?title:
    selector==='[data-cmd="retryGraphics"]'&&modal.innerHTML.includes('Retry graphics')?retry:null;
  const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  click('menu');click('load');
  const render=h.view.render;
  h.view.render=()=>{throw Error('No frame');};
  click('restore');
  assert.deepEqual(focused,['title','retryGraphics']);
  assert.match(modal.innerHTML,/Retry graphics/);
  h.view.render=render;
  click('retryGraphics');
  assert.equal(modal.className,end);
  assert(modal.open);
});

test('A failed checkpoint draw keeps the lethal poison warning through graphics retry',async()=>{
  const data=new Map(),errors=[];
  const h=await boot({audio:{console:{error:e=>errors.push(e)}},localStorage:{
    getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)
  }});
  const g=h.game,modal=h.elements.modal;
  g.spawn(0,['orc'],false);
  g.alert(0);
  g.s.party[0].hp=2;
  g.s.bag.potion=1;
  g.timers.poison=g.s.poisonSeconds=.001;
  const checkpoint='legendofmacar.underworld.book1.v2.checkpoint';
  const saved=JSON.stringify(g.combatSnapshot());
  data.set(checkpoint,saved);
  const click=(cmd,arg)=>h.listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  click('menu');click('load');
  const render=h.view.render,fault=Error('No frame');
  h.view.render=()=>{throw fault;};
  click('restore');
  assert.deepEqual(errors,[fault]);
  assert.equal(modal.className,'pack');
  assert.match(modal.innerHTML,/Poison can be fatal/);
  click('close');click('potion','pack');
  h.frame();h.frame();
  assert.ok(modal.open);
  h.view.render=render;
  click('retryGraphics');
  h.frame();h.frame();
  assert.ok(modal.open);
  assert.equal(modal.className,'pack');
  assert.equal(h.game.s.party[0].hp,2);
  assert.equal(h.game.timers.poison,.001);
  assert.equal(h.game.s.bag.potion,1);
  click('potion','pack');
  h.frame();h.frame();
  assert.equal(h.game.s.bag.potion,0);
  assert.equal(h.game.timers.poison,0);
  assert.ok(!h.game.s.dead);
  assert.equal(data.get(checkpoint),saved);
});
