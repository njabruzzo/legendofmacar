'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

const choice='Blue lights: awaken Pordum or any brother in reach.';
for(const coarse of [false,true])test('Opening copy allows Orbo before Pordum, touch='+coarse,async()=>{
  const {game:g,listeners,elements,frame}=await boot({coarse});
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  frame();
  assert(elements.quest.innerHTML.includes(choice));
  const goal=g.guide.name;
  assert.equal(goal,'Pordum');
  const orbo=g.items.find(o=>o.act==='orbo');
  Object.assign(g.p,{x:orbo.x,y:orbo.y+1.2,yaw:0});
  frame(80);
  assert.equal(g.nearby()?.act,'orbo');
  assert.equal(g.guide.name,goal);
  assert.match(elements.prompt.innerHTML,/Awaken Orbo/);
  assert(elements.quest.innerHTML.includes(choice));
  if(coarse)click('use');
  else listeners.keydown({key:'e',code:'KeyE',preventDefault(){}});
  for(let i=0;i<34&&!elements.modal.open;i++)frame();
  assert.equal(g.allies,1);
  assert(elements.modal.open);
  click('close');
  frame();
  assert(!elements.quest.innerHTML.includes(choice));
});
