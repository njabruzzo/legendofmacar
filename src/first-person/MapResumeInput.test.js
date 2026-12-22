'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const {timing}=require('./Maul');

for(const coarse of [false,true])for(const action of ['guard','attack']){
  test('Map pauses a held '+action+' and clears its input, touch='+coarse,async()=>{
    const {game:g,listeners:l,frame,document,elements}=await boot({coarse});
    const key=action==='guard'?'2':'1';
    const target=cmd=>({closest:()=>({dataset:{cmd}})});
    const pointer=(type,id,cmd)=>l[type]({type,pointerType:'touch',pointerId:id,isPrimary:id===1,
      button:0,clientX:120,clientY:40,target:target(cmd)});
    const press=()=>coarse?pointer('pointerdown',1,action):l.keydown({key,preventDefault(){}});
    const toggleMap=()=>{
      l.keydown({key:'m',preventDefault(){}});
      l.keyup({key:'m'});
    };
    frame();
    press();
    // Interrupt a half-raised block or the last 10 ms before contact.
    const guarding=action==='guard';
    for(let i=0;i<(guarding?6:timing.contact*100-1);i++)frame(10);
    const progress=()=>guarding?g.guardPose:g.pendingStrike?.remaining;
    const held=progress();
    assert(held>0&&held<1);
    if(coarse){
      document.elementFromPoint=()=>target('map');
      pointer('pointerdown',2,'map');
      pointer('pointerup',2,'map');
    }else toggleMap();
    assert.equal(elements.modal.className,'map');
    frame(3000);
    if(coarse)l.click({target:target('close'),detail:1});
    else toggleMap();
    assert(!elements.modal.open);
    frame(10); // Resuming resets the frame clock.
    assert.equal(progress(),held);

    // Leave the old contact down past recovery. Only the committed hit may land.
    let contacts=0;
    for(let i=0;i<100;i++){
      frame(10);
      if(g.fx.swing)contacts++;
      if(!i)assert(guarding?!g.guarding:g.fx.swing);
    }
    assert.equal(contacts,guarding?0:1);
    assert.equal(g.guardPose,0);
    assert.equal(g.timers.swing,0);
    if(coarse)pointer('pointerup',1,action);
    else l.keyup({key});
    press();
    frame(10);
    assert(guarding?g.guarding:g.pendingStrike);
  });
}
