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
