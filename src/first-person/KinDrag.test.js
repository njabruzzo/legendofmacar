'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const side of [-1,1])test('Awakening follows a held entrance swipe, side '+side,async()=>{
  const {game:g,frame,elements,listeners}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
  g.p.y-=.8;
  g.p.yaw=-.34*side;
  frame(90);
  const from=side>0?'Pordum':'Orbo',to=side>0?'Orbo':'Pordum';
  assert.match(elements.prompt.innerHTML,new RegExp('Awaken '+from));
  function send(type,clientX){
    listeners[type]({type,clientX,clientY:140,pointerType:'touch',pointerId:1,
      button:0,buttons:1,target:{closest:()=>null}});
  }
  send('pointerdown',590);
  send('pointermove',590+120*side);
  frame(8);
  assert.ok(g.nearby().label.includes(to));
  assert.match(elements.prompt.innerHTML,new RegExp('Awaken '+to));
  assert.doesNotMatch(elements.prompt.innerHTML,new RegExp(from));
  assert.equal(g.allies,0);
  send('pointermove',590);
  frame(8);
  assert.match(elements.prompt.innerHTML,new RegExp('Awaken '+from));
  assert.equal(g.allies,0);
});
