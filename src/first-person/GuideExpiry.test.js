'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const end of ['pointercancel','pointerup'])test('Awaken stays under the finger through guide expiry and '+end,async()=>{
  const {listeners:l,document,game:g,elements,frame}=await boot({coarse:true,audio:{innerWidth:540,innerHeight:280}});
  const click=cmd=>l.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  frame();click('use');
  for(let i=0;i<34&&!elements.modal.open;i++)frame();
  assert(elements.modal.open);
  click('close');
  const expires=g.time+12;
  const fendur=g.items.find(o=>o.act==='fendur');
  Object.assign(g.p,{x:fendur.x,y:fendur.y+2,yaw:0});
  const hint=elements.hint;
  hint.querySelector=selector=>selector==='.directions'&&hint.innerHTML.includes('dismissGuide')?{}:null;
  const button={dataset:{cmd:'use'}};
  document.elementFromPoint=()=>({closest:()=>button});
  const touch=(type,id)=>l[type]({type,pointerType:'touch',pointerId:id,isPrimary:true,
    button:0,clientX:332,clientY:172,target:{closest:()=>button}});
  g.time=expires-.15;
  frame(80);
  assert.match(elements.prompt.innerHTML,/Awaken Fendur/);
  assert.match(hint.innerHTML,/Split stone unlocked/);
  assert(g.time<expires);
  touch('pointerdown',1);
  for(let i=0;i<5;i++)frame(80);
  assert(g.time>expires);
  assert.match(hint.innerHTML,/Split stone unlocked/);
  assert.equal(g.allies,1);
  touch(end,1);
  frame(80);
  assert.doesNotMatch(hint.innerHTML,/Split stone unlocked/);
  if(end==='pointercancel'){
    assert.equal(g.allies,1);
    touch('pointerdown',2);
    frame(80);
    assert.doesNotMatch(hint.innerHTML,/Split stone unlocked/,'A late tap must not restore expired directions');
    touch('pointerup',2);
  }
  assert.equal(g.allies,2);
});
