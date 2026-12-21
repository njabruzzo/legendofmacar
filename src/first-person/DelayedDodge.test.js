'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('A late click after two Dodge taps cannot spend stamina again',async()=>{
  const {game:g,listeners:l,document,frame}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
  frame();
  const button={dataset:{cmd:'dodge'}},target={closest:()=>button};
  document.elementFromPoint=()=>target;
  const send=(type,id)=>l[type]({type,pointerId:id,pointerType:'touch',isPrimary:false,
    button:0,clientX:700,clientY:250,target,detail:type==='click'?1:0});
  for(const id of [2,3]){
    send('pointerdown',id);
    send('pointerup',id);
    frame(100);
  }
  frame(100);
  assert(g.canDodge);
  send('click',2);
  send('click',3);
  assert.equal(g.p.stamina,78);
  send('pointerdown',2);
  send('pointerup',2);
  assert.equal(g.p.stamina,56);
});
