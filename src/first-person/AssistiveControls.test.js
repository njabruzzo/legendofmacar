'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');
test('Keyboard-focused HUD buttons and assistive Block clicks remain usable',async()=>{
  const {game,listeners,frame}=await bootPlay();
  const button=(cmd,focused=true)=>({matches:s=>focused&&s==='button[data-cmd]:focus-visible',
    closest:()=>({dataset:{cmd,arg:''}})});
  const block=button('guard');
  const key=(key,code,target,repeat=false)=>{
    let prevented=false;
    listeners.keydown({key,code,target,repeat,preventDefault(){prevented=true;}});
    return prevented;
  };
  const click=(target,detail=0)=>listeners.click({target,detail});
  frame();
  assert.equal(key(' ','Space',block),false,'Let Space activate the focused button');
  assert.equal(key('Enter','Enter',block,true),true,'Do not repeat native activation');
  assert.equal(key('Enter','Enter',block),false,'Let Enter activate the focused button');
  click(block);
  frame(0);frame();
  assert.ok(game.guarding,'Assistive activation is a real Block tap');
  frame();assert.equal(game.guarding,false,'No stuck guard after an assistive tap');
  click(block,1);frame();assert.equal(game.guarding,false,'Do not duplicate a pointer-owned click');
  click(block);
  key('i','KeyI',null);key('i','KeyI',null);
  frame();frame();assert.equal(game.guarding,false,'Pause clears pending assistive input');
  const attack=button('attack');
  assert.equal(key('Enter','Enter',attack),false);
  click(attack);assert.ok(game.pendingStrike,'Native activation attacks');
  assert.equal(key(' ','Space',button('guard',false)),true,'Mouse focus retains dodge hotkey');
});
