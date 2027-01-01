'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('Arrow keys return to movement after closing a focused volume slider',async()=>{
  const {listeners,elements:{modal},document,game,frame}=await boot();
  const slider={type:'range'};
  modal.contains=node=>node===slider;
  function press(key,repeat=false){
    let prevented=false;
    listeners.keydown({key,repeat,target:document.activeElement,preventDefault(){prevented=true;}});
    return prevented;
  }
  frame();
  press('Escape');
  assert(modal.open);
  assert.match(modal.innerHTML,/data-level=/);
  document.activeElement=slider;
  const controls=['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','PageUp','PageDown'];
  for(const key of controls)assert.equal(press(key),false,key);
  press('Escape');
  modal.events.cancel({preventDefault(){}});
  assert(!modal.open);
  const yaw=game.p.yaw;
  assert.equal(press('ArrowRight',true),true);
  frame();
  frame();
  assert.equal(game.p.yaw,yaw,'held slider input must not start a turn');
  listeners.keyup({key:'ArrowRight'});
  for(const key of controls){
    assert.equal(press(key),true,key);
    listeners.keyup({key});
  }
  press('ArrowRight');
  frame();
  assert(game.p.yaw-yaw>0.01);
  listeners.keyup({key:'ArrowRight'});
  const stopped=game.p.yaw;
  frame();
  assert(Math.abs(game.p.yaw-stopped)<1e-9);
});
