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
