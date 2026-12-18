'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('Dismiss awakening directions without releasing the movement thumb',async()=>{
  const {listeners:l,document,game:g,elements,frame}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
  const click=cmd=>l.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  frame();click('use');
  for(let i=0;i<34&&!elements.modal.open;i++)frame();
  assert(elements.modal.open);
  click('close');
  const guide={dataset:{cmd:'dismissGuide'}};
  let hit=guide;
  document.elementFromPoint=()=>({closest:()=>hit});
  const touch=(type,id,y)=>l[type]({type,pointerType:'touch',pointerId:id,isPrimary:id===1,
    button:0,clientX:id===1?100:530,clientY:y,target:{closest:()=>id===1?null:guide}});
  touch('pointerdown',1,280);touch('pointermove',1,230);frame();frame();
  assert(g.running);
  touch('pointerdown',2,200);touch('pointercancel',2,200);
  touch('pointerdown',3,200);hit={dataset:{cmd:'dismissGuide'}};touch('pointerup',3,200);
  assert.match(elements.hint.innerHTML,/unlocked/);
  hit=guide;
  touch('pointerdown',4,200);touch('pointerup',4,200);
  assert.doesNotMatch(elements.hint.innerHTML,/unlocked/);
  frame();
  assert(g.running);
});
