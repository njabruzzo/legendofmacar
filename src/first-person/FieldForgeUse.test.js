'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const search of [false,true]){
  test((coarse?'Touch':'Keyboard')+' refreshes the Floor IX prompt before '+(search?'searching':'crafting'),async()=>{
    const {game:g,elements,frame,listeners}=await boot({coarse});
    for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=7;
    Object.assign(g.p,{x:1.68,y:30.9,pitch:-.65});
    const forge=g.items.find(o=>o.act==='forge');
    function look(tools,ms){
      const item=tools?g.area.tools:forge;
      g.p.yaw=Math.atan2(item.x-g.p.x,g.p.y-item.y);
      frame(ms);
    }
    function use(){
      if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
      else listeners.keydown({key:'e',preventDefault(){}});
      frame(80);
    }
    look(!search,100);
    const before=elements.prompt.innerHTML;
    assert(before.includes(search?'Visit the forge':'Search tools'));
    look(search,10);
    assert.equal(elements.prompt.innerHTML,before);
    use();
    assert(!elements.modal.open&&!g.floor.searched.includes(7));
    assert(elements.prompt.innerHTML.includes(search?'Search tools':'Visit the forge'));
    use();
    assert.equal(!!elements.modal.open,!search);
    assert.equal(g.floor.searched.includes(7),search);
  });
}

for(const overlap of [false,true])test('Opening the Field Forge cannot brew a potion, overlapping press='+overlap,async()=>{
  const {game:g,frame,elements,document,listeners}=await boot({coarse:true});
  for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=7;
  const forge=g.items.find(o=>o.act==='forge');
  Object.assign(g.p,{x:1.68,y:30.9,pitch:-.65});
  g.p.yaw=Math.atan2(forge.x-g.p.x,g.p.y-forge.y);
  const bag=g.s.bag,count=bag.potion;
  bag.barley=bag.resin=2;
  frame(100);
  assert.match(elements.prompt.innerHTML,/Visit the forge/);
  const use={dataset:{cmd:'use'},closest:()=>use};
  const recipe={dataset:{cmd:'craft',arg:'healing_potion'},closest:()=>recipe};
  const send=(type,target,pointerId)=>listeners[type]({type,target,pointerId,pointerType:'touch',
    isPrimary:true,button:0,clientX:240,clientY:180,detail:type==='click'?1:0,preventDefault(){}});
  document.elementFromPoint=()=>use;
  send('pointerdown',use,9);
  send('pointerup',use,9);
  assert.ok(elements.modal.open);
  assert.match(elements.modal.innerHTML,/data-arg="healing_potion"/);
  // The dialog can put a recipe under the finger before the native click arrives.
  document.elementFromPoint=()=>recipe;
  if(overlap)send('pointerdown',recipe,10);
  send('click',recipe,9);
  assert.deepEqual([bag.barley,bag.resin,bag.potion],[2,2,count]);
  if(!overlap)send('pointerdown',recipe,10);
  send('pointerup',recipe,10);
  send('click',recipe,10);
  assert.deepEqual([bag.barley,bag.resin,bag.potion],[1,1,count+1]);
});

test('The Field Forge searches its tools once and refreshes recipes without leaving crafting',async()=>{
  const {game:g,frame,elements,listeners}=await boot({coarse:true});
  for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=7;
  const forge=g.items.find(o=>o.act==='forge');
  Object.assign(g.p,{x:1.68,y:30.9,pitch:-.65});
  g.p.yaw=Math.atan2(forge.x-g.p.x,g.p.y-forge.y);
  const bag=g.s.bag,gold=bag.gp;
  bag.barley=bag.resin=0;
  g.rng=()=>.5;
  const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  frame(100);
  click('use');
  const modal=elements.modal;
  assert.ok(modal.open);
  assert.match(modal.innerHTML,/data-cmd="forgeSearch" data-arg="9:7"/);
  const potionButton=()=>modal.innerHTML.match(/<button [^>]*data-arg="healing_potion"[^>]*>/)[0];
  assert.match(potionButton(),/ disabled/);
  click('forgeSearch','8:7');
  click('forgeSearch','9:6');
  assert.ok(modal.open&&!g.floor.searched.includes(7));
  assert.equal(bag.gp,gold);
  click('forgeSearch','9:7');
  assert.ok(modal.open);
  assert.deepEqual([...g.floor.searched],[7]);
  assert.deepEqual([bag.gp,bag.barley,bag.resin],[gold+14,1,1]);
  assert.doesNotMatch(modal.innerHTML,/data-cmd="forgeSearch"/);
  assert.doesNotMatch(potionButton(),/ disabled/);
  assert.match(modal.innerHTML,/role="status".*Cache/);
  const after={...bag};
  click('forgeSearch','9:7');
  assert.deepEqual({...bag},after);
  click('craft','healing_potion');
  assert.match(modal.innerHTML,/role="status".*Crafted Healing Potion/);
  assert.ok(modal.open);
});

test('Crafting cannot search absent tools, search during combat or accept a dismissed offer',async()=>{
  const {game:g,elements,listeners}=await boot();
  const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  const modal=elements.modal;
  g.s.ix=16;
  assert.equal(g.room.action,'forge');
  assert.ok(!g.area.tools);
  const before={...g.s.bag};
  click('forge');
  assert.ok(modal.open);
  assert.doesNotMatch(modal.innerHTML,/data-cmd="forgeSearch"/);
  click('forgeSearch','1:16');
  assert.ok(!g.floor.searched.includes(16));
  assert.deepEqual({...g.s.bag},before);
  click('close');

  for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=7;
  const bag={...g.s.bag};
  click('forge');
  assert.match(modal.innerHTML,/data-cmd="forgeSearch" data-arg="9:7"/);
  g.s.combat={};
  click('forgeSearch','9:7');
  assert.ok(modal.open&&!g.floor.searched.includes(7));
  assert.deepEqual({...g.s.bag},bag);
  g.s.combat=null;
  click('close');
  click('forgeSearch','9:7');
  assert.ok(!modal.open&&!g.floor.searched.includes(7));
  assert.deepEqual({...g.s.bag},bag);
});
