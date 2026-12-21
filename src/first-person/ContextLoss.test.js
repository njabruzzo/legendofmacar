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

test('Retry graphics returns focus to the lethal poison warning and keeps the pack paused',async()=>{
  const {game:g,elements,frame,listeners,view}=await boot();
  const {scene,modal}=elements;
  g.spawn(0,['orc'],false);
  g.alert(0);
  g.s.party[0].hp=2;
  g.s.bag.potion=1;
  g.timers.poison=g.s.poisonSeconds=.001;
  let focus;
  const heading={insertAdjacentHTML(){},setAttribute(){},focus(){focus='heading';}};
  modal.querySelector=selector=>{
    if(selector==='#dialog-title')return heading;
    if(selector==='#pack-poison')return modal.innerHTML.includes('id="pack-poison"')?{}:null;
    if(selector==='[data-cmd="retryGraphics"]'||selector==='[data-cmd="close"]')
      return {focus(){focus=selector;}};
    return null;
  };
  const click=cmd=>listeners.click({detail:0,target:{closest:()=>({dataset:{cmd}})}});
  click('pack');
  assert.equal(focus,'heading');
  const before=g.time,prepare=view.prepare;
  scene.events.webglcontextlost({preventDefault(){}});
  view.prepare=()=>{throw Error('Device still unavailable');};
  scene.events.webglcontextrestored();
  assert.equal(focus,'[data-cmd="retryGraphics"]');
  view.prepare=prepare;
  click('retryGraphics');
  frame();frame();
  assert.ok(modal.open);
  assert.equal(modal.className,'pack');
  assert.equal(g.time,before);
  assert.equal(g.timers.poison,.001);
  assert.equal(g.s.party[0].hp,2);
  assert.equal(g.s.bag.potion,1);
  assert.equal(focus,'heading');
});
