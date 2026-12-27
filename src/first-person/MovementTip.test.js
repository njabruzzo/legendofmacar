'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const rear of [false,true])test('Movement tips follow the prompt even when the words stay the same, rear='+rear,async()=>{
  const {game:g,frame,listeners:l,elements:{hint,prompt}}=await boot({coarse:true,audio:{innerWidth:460,innerHeight:250}});
  if(rear)l.keydown({key:'o',preventDefault(){}});
  frame(100);
  const tip='Left thumb to move   ·   Drag to look',start=g.p.yaw;
  assert.match(prompt.innerHTML,/Awaken Pordum/);
  assert.equal(hint.innerHTML,tip);
  assert.equal(hint.className,'');
  g.p.yaw=Math.PI/2;frame(100);
  assert.equal(prompt.innerHTML,'');
  assert.equal(hint.innerHTML,tip);
  assert.equal(hint.className,'movement-tip');
  g.p.yaw=start;frame(100);
  assert.match(prompt.innerHTML,/Awaken Pordum/);
  assert.equal(hint.className,'');
  g.p.yaw=Math.PI/2;
  for(const [steps,copy] of [[8,tip],[9,'Tap a prompt to interact'],[21,'Sneak · Tap the stick, then drag it'],[32,'']]){
    g.s.steps=steps;frame(100);
    assert.equal(hint.innerHTML,copy);
    assert.equal(hint.className,copy?'movement-tip':'');
  }
});
