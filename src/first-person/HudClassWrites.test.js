'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('The HUD updates camera and aim classes only when they change',async()=>{
  const {elements:{game,reticle},frame,listeners}=await boot();
  frame(100);
  const writes=[];
  for(const el of [game,reticle]){
    let current=el.className;
    Object.defineProperty(el,'className',{
      get(){return current;},
      set(value){writes.push(el===game?'game':'reticle');current=value;}
    });
  }
  frame(100);
  assert.deepEqual(writes,[]);
  listeners.keydown({key:'o',preventDefault(){}});
  frame(100);
  assert.match(game.className,/behind/);
  assert.deepEqual(writes,['game']);
  listeners.keydown({key:'2',preventDefault(){}});
  frame(100);
  assert.match(reticle.className,/guard/);
  frame(100);
  assert.deepEqual(writes,['game','reticle']);
});
