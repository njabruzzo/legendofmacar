'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const key of ['Escape','m','i'])for(const early of [false,true]){
  test('Keyboard '+key+' interrupts a held touch, resume before release='+early,async()=>{
    const {game:g,listeners:l,frame,document,elements}=await boot({coarse:true});
    frame();
    const button={dataset:{cmd:'dodge'}},target={closest:()=>button};
    document.elementFromPoint=()=>target;
    const send=type=>l[type]({type,pointerId:2,pointerType:'touch',isPrimary:false,
      button:0,clientX:730,clientY:280,target,detail:type==='click'?1:0});
    const close=()=>l.click({target:{closest:()=>({dataset:{cmd:'close'}})},detail:1});
    const before=g.p.stamina;
    send('pointerdown');
    l.keydown({key,preventDefault(){}});
    assert.ok(elements.modal.open);
    if(early)close();
    send('pointerup');
    if(!early)close();
    send('click');
    assert.equal(g.p.stamina,before);
    send('pointerdown');
    send('pointerup');
    assert.equal(g.p.stamina,before-22);
  });
}
