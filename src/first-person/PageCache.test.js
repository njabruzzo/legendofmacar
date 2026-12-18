'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('A cached page pauses and clears held movement even without a blur event',async()=>{
  const {game,elements,frame,listeners}=await boot();
  const event={key:'w',code:'KeyW',preventDefault(){}};
  frame();frame();
  listeners.keydown(event);
  const before=game.time;
  listeners.pagehide({persisted:true});
  assert.ok(elements.modal.open);
  frame();frame();
  assert.equal(game.time,before);
  elements.modal.events.cancel({preventDefault(){}});
  const x=game.p.x,y=game.p.y;
  frame();frame();
  assert.ok(game.time>before);
  assert.equal(game.p.x,x);
  assert.equal(game.p.y,y);
});

test('A non-cached page exit saves without opening a pause dialog',async()=>{
  let writes=0;
  const {elements,listeners}=await boot({localStorage:{getItem(){return null;},setItem(){writes++;}}});
  const before=writes;
  listeners.pagehide({persisted:false});
  assert.ok(writes>before);
  assert.ok(!elements.modal.open);
});
