'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('A new touch sequence releases an abandoned movement stick',async()=>{
  const {listeners,game,frame}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
  frame();
  const send=(type,id,x,y)=>listeners[type]({type,pointerType:'touch',pointerId:id,isPrimary:true,
    button:0,clientX:x,clientY:y,target:{closest:()=>null}});
  send('pointerdown',1,120,280);
  send('pointermove',1,120,230);
  frame();
  assert(game.running);
  // No release or cancellation reached the document before the next gesture.
  send('pointerdown',3,700,200);
  const y=game.p.y;
  frame();frame();
  assert.equal(game.p.y,y);
  assert(!game.running);
  send('pointerup',3,700,200);
  send('pointerdown',4,120,280);
  send('pointermove',4,120,230);
  frame();
  assert(game.running);
});
