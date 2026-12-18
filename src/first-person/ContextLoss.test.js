'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('Dismissing pause cannot restart the simulation while the WebGL scene is unavailable',async()=>{
  const {game,elements,frame,listeners}=await boot();
  const {scene,modal}=elements;
  const event={preventDefault(){}};
  frame();frame();
  const before=game.time;
  scene.events.webglcontextlost(event);
  assert.ok(modal.open);
  listeners.resize();
  modal.events.cancel(event);
  frame();frame();
  assert.equal(game.time,before);
  assert.ok(modal.open);
  scene.events.webglcontextrestored();
  assert.ok(modal.open);
  modal.events.cancel(event);
  frame();frame();
  assert.ok(game.time>before);
});

for(const phase of ['prepare','render'])test('Retry a failed graphics '+phase+' without losing the expedition',async()=>{
  const {game,elements,frame,listeners,view}=await boot();
  const {scene,modal}=elements;
  const event={preventDefault(){}};
  frame();frame();
  const before=game.time;
  const original=view[phase];
  let attempts=0,markup='';
  view[phase]=(...args)=>{
    if(++attempts===1)throw Error('Device still unavailable');
    return original(...args);
  };
  modal.querySelector=selector=>selector==='#dialog-title'?{
    insertAdjacentHTML(position,html){markup=html;}
  }:null;
  scene.events.webglcontextlost(event);
  scene.events.webglcontextrestored();
  assert.match(markup,/Retry graphics/);
  frame();frame();
  assert.equal(game.time,before);
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  click('retryGraphics');
  assert.equal(attempts,2);
  assert.ok(modal.open);
  click('close');
  frame();frame();
  assert.ok(game.time>before);
});
