'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const cmd of ['menu','map','pack','journal','hero']){
  test('A second finger opens '+cmd+' and releases movement',async()=>{
    const {listeners:l,game:g,document,frame,elements}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
    frame();
    const button={dataset:{cmd,arg:cmd==='hero'?'0':''}};
    let hit=button;
    document.elementFromPoint=()=>({closest:()=>hit});
    const touch=(type,id,y)=>l[type]({type,pointerId:id,pointerType:'touch',isPrimary:id===1,
      button:0,clientX:id===1?120:730,clientY:y,target:{closest:()=>id===1?null:button}});
    touch('pointerdown',1,280);
    touch('pointermove',1,230);
    frame();
    assert(g.running);
    touch('pointerdown',2,60);
    touch('pointercancel',2,60);
    assert(!elements.modal.open);
    touch('pointerdown',3,60);
    hit={dataset:{...button.dataset}};
    touch('pointerup',3,60);
    assert(elements.modal.open);
    assert.equal(elements.modal.className,cmd);
    const y=g.p.y;
    l.click({target:{closest:()=>({dataset:{cmd:'close'}})},detail:1});
    frame();frame();
    assert.equal(g.p.y,y);
    assert(!g.running);
  });
}
