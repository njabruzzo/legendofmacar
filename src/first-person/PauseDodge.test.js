'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const panel of ['powers','pack','menu','map','journal','hero'])for(const early of [true,false]){
  test('Pause while steering with Dodge held, '+panel+', close first='+early,async()=>{
    const {game:g,listeners:l,frame,document,elements}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
    frame();
    const dodge={dataset:{cmd:'dodge'}},pause={dataset:{cmd:panel,arg:panel==='hero'?'0':undefined}};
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

for(const action of ['power','potion'])test('Menu interrupts pending '+action+' before its release',async()=>{
  const {game:g,listeners:l,frame,document,elements}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
  frame();
  g.s.party[0].hp-=3;
  g.s.bag.potion=2;
  g.mobs=[];
  g.spawn(0,['orc'],false);
  Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-2});
  g.p.yaw=0;
  const focus=g.s.focus;
  const spend={dataset:{cmd:action,arg:action==='power'?'0':undefined}},menu={dataset:{cmd:'menu'}};
  const target=x=>({closest:()=>x<700?menu:spend});
  document.elementFromPoint=target;
  const touch=(type,id,x)=>l[type]({type,pointerId:id,pointerType:'touch',isPrimary:false,
    button:0,clientX:x,clientY:280,target:target(x),detail:type==='click'?1:0});
  touch('pointerdown',2,730);
  touch('pointerdown',3,600);
  touch('pointerup',3,600);
  touch('pointerup',2,730);
  assert.equal(elements.modal.className,'menu');
  l.click({target:{closest:()=>({dataset:{cmd:'close'}})},detail:1});
  touch('click',2,730);
  assert.equal(g.s.focus,focus);
  assert.equal(g.s.bag.potion,2);
  touch('pointerdown',2,730);
  touch('pointerup',2,730);
  assert.equal(g.s.focus,focus-(action==='power'?1:0));
  assert.equal(g.s.bag.potion,action==='potion'?1:2);
});

for(const panel of ['powers','menu','pack'])for(const early of [false,true]){
  test('A pending '+panel+' tap rejects a later Dodge click, early close='+early,async()=>{
    const {game:g,listeners:l,frame,document}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
    frame();
    const pause={dataset:{cmd:panel}},dodge={dataset:{cmd:'dodge'}};
    const target=x=>({closest:()=>x<350?null:x<700?pause:dodge});
    document.elementFromPoint=target;
    const send=(type,id,x)=>l[type]({type,pointerId:id,pointerType:'touch',isPrimary:id===1,
      button:0,clientX:x,clientY:280,target:target(x),detail:type==='click'?1:0});
    const close=()=>l.click({target:{closest:()=>({dataset:{cmd:'close'}})},detail:1});
    send('pointerdown',1,120);
    send('pointermove',1,156);
    frame();
    const before=g.p.stamina;
    send('pointerdown',3,600);
    send('pointerdown',2,730);
    send('pointerup',3,600);
    if(early)close();
    send('pointerup',2,730);
    if(!early)close();
    send('click',2,730);
    assert.equal(g.p.stamina,before);
    l.click({target:target(730),detail:0,pointerId:2});
    assert.equal(g.p.stamina,before-22);
  });
}
