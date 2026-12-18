'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('Escape still pauses if the browser refuses to release the mouse',async()=>{
  const {listeners,document,elements,game:g,frame}=await boot();
  document.pointerLockElement=elements.game;
  document.exitPointerLock=()=>{throw Error('release refused');};
  listeners.pointerlockchange();
  listeners.keydown({key:'w',code:'KeyW',preventDefault(){}});
  frame();
  listeners.keydown({key:'Escape',preventDefault(){}});
  assert.ok(elements.modal.open);
  const {x,y,yaw}=g.p;
  listeners.mousemove({movementX:100,movementY:0});
  frame();
  assert.deepEqual([g.p.x,g.p.y,g.p.yaw],[x,y,yaw]);
  document.pointerLockElement=null;
  listeners.pointerlockchange();
  assert.ok(elements.modal.open);
  listeners.click({target:{closest:()=>({dataset:{cmd:'close'}})},detail:1});
  assert.equal(elements.modal.open,false);
  frame();
  assert.deepEqual([g.p.x,g.p.y],[x,y]);
});
