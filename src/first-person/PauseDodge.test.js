'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const panel of ['powers','pack','menu'])for(const early of [true,false]){
  test('Pause while steering with Dodge held, '+panel+', close first='+early,async()=>{
    const {game:g,listeners:l,frame,document,elements}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
    frame();
    const dodge={dataset:{cmd:'dodge'}},pause={dataset:{cmd:panel}};
    const target=x=>({closest:()=>x<350?null:x<700?pause:dodge});
    document.elementFromPoint=target;
    const touch=(type,id,x)=>l[type]({type,pointerId:id,pointerType:'touch',isPrimary:id===1,
      button:0,clientX:x,clientY:280,target:target(x),detail:type==='click'?1:0});
    const close=()=>l.click({target:{closest:()=>({dataset:{cmd:'close'}})},detail:1});
    touch('pointerdown',1,120);
    touch('pointermove',1,156);
    frame();
    const before=g.p.stamina;
    touch('pointerdown',2,730);
    touch('pointerdown',3,600);
    touch('pointerup',3,600);
    assert.equal(elements.modal.className,panel);
    if(early)close();
    touch('pointerup',2,730);
    if(!early)close();
    touch('click',2,730);
    assert.equal(g.p.stamina,before);
    touch('pointerdown',2,730);
    touch('pointerup',2,730);
    assert.equal(g.p.stamina,before-22);
  });
}
