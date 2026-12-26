'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('A low aim at the Ruby Den barrel shares Search with the swarm beyond it',async()=>{
  const {game:g,frame,listeners,document,elements:{prompt,modal}}=await boot({coarse:true});
  g.rng=()=>.5;
  g.floor.lever=true;g.travel(2);
  g.s.ix=4;
  if(g.hostile(g.room))g.passUnseen(4);
  const yaw=.373698776;
  Object.assign(g.p,{x:1.63,y:44.955255888,yaw,pitch:0});
  assert(g.world.free(g.p.x,g.p.y,.29));
  for(const [heading,pitch] of [[yaw,0],[.18,-.35]]){
    Object.assign(g.p,{yaw:heading,pitch});
    assert.equal(g.approach()?.ix,10);
    assert.equal(g.nearby(),null);
  }
  Object.assign(g.p,{yaw,pitch:-.35});
  frame(16);
  assert.equal(g.approach()?.ix,10);
  assert.match(prompt.innerHTML,/data-cmd="use"[^>]*aria-label="Search supplies"/);
  assert.match(prompt.innerHTML,/data-cmd="approach"[^>]*aria-label="Divert the swarm"/);
  function tap(cmd,id,clientX){
    const button={dataset:{cmd}},target={closest:()=>button};
    document.elementFromPoint=()=>target;
    for(const type of ['pointerdown','pointerup','click'])listeners[type]({
      type,target,pointerId:id,pointerType:'touch',isPrimary:true,button:0,
      clientX,clientY:250,timeStamp:id*100,detail:type==='click'?1:0
    });
  }
  tap('use',2,110);
  frame(16);
  assert.deepEqual([...g.floor.searched],[4]);
  assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
  assert.match(prompt.innerHTML,/data-cmd="approach"/);
  tap('approach',3,110);
  assert(!modal.open);
  tap('approach',4,160);
  assert(modal.open&&!g.s.combat);
  assert.match(modal.innerHTML,/data-cmd="check" data-arg="10"/);
});

test('Crouched rear aim clears the rim until Macar looks down',async()=>{
  const {game:g,frame,listeners}=await boot();
  g.rng=()=>.5;
  g.floor.lever=true;g.travel(2);
  g.s.ix=4;
  if(g.hostile(g.room))g.passUnseen(4);
  Object.assign(g.p,{x:1.35,y:44.99,yaw:.4,pitch:.05});
  const press=key=>{
    listeners.keydown({key,preventDefault(){}});
    listeners.keyup({key});
  };
  listeners.keydown({key:'c',preventDefault(){}});
  frame(16);frame(16);
  assert(g.sneak&&!g.behindMacar&&g.world.free(g.p.x,g.p.y,.29));
  assert.equal(g.approach()?.ix,10);
  assert.equal(g.nearby()?.act,'barrel');
  press('o');
  assert(g.behindMacar&&g.rearViewClear(g.behindCamera()));
  assert.equal(g.nearby(),null);
  g.p.pitch=-.1;
  assert(g.rearViewClear(g.behindCamera()));
  assert.equal(g.nearby()?.act,'barrel');
  const gold=g.s.bag.gp;
  press('e');
  assert(g.s.bag.gp>gold);
  const reward={...g.s.bag};
  press('e');
  assert.deepEqual({...g.s.bag},reward);
  assert.deepEqual([...g.floor.searched],[4]);
  assert.equal(g.approach()?.ix,10);
});

for(const [sneak,hit,miss] of [[false,-.097,-.085],[true,-.43,-.47]]){
  test('The Ruby Den barrel follows its visible '+(sneak?'lower face':'lid')+' beside the patrol',async()=>{
    const {game:g}=await boot();
    g.rng=()=>.5;
    g.floor.lever=true;g.travel(2);
    g.s.ix=4;
    if(g.hostile(g.room))g.passUnseen(4);
    // The standing ray crosses wood at 1.240 m, the crouched ray at .062 m.
    // At the centre of the cask both are already beyond its vertical bounds.
    g.sneak=sneak;
    Object.assign(g.p,{x:1.63,y:44.955255888,yaw:.373698776,pitch:miss});
    assert.equal(g.approach()?.ix,10);
    assert.equal(g.nearby(),null);
    g.p.pitch=hit;
    assert.equal(g.approach()?.ix,10);
    assert.equal(g.nearby()?.act,'barrel');
  });
}

test('Short landscape keeps the crouch hint clear of Search and Approach',async()=>{
  const {game:g,frame,listeners,elements:{prompt,hint}}=await boot({
    coarse:true,audio:{innerWidth:568,innerHeight:320}
  });
  g.rng=()=>.5;
  g.floor.lever=true;g.travel(2);
  g.s.ix=4;
  Object.assign(g.p,{x:1.63,y:44.955255888,yaw:.373698776,pitch:-.35});
  listeners.keydown({key:'c',preventDefault(){}});
  frame(16);frame(16);
  assert(g.sneak);
  assert.match(prompt.innerHTML,/aria-label="Search supplies"/);
  assert.match(prompt.innerHTML,/data-cmd="approach"/);
  assert.doesNotMatch(hint.innerHTML,/Moving quietly/);
  g.p.yaw=-Math.PI/2;
  frame(100);
  assert(g.sneak);
  assert.equal(prompt.innerHTML,'');
  assert.match(hint.innerHTML,/Moving quietly/);
});

for(const [act,ix,x,y,yaw,label] of [
  ['barrel',0,33.23,59.05,Math.PI/2,'Search supplies'],
  ['chest',5,2.38,31.35,-Math.PI/2,'Open chest'],
  ['vault',13,68.635,16,Math.PI/2,'Loot the secret vault']
]){
  test('Short touch keeps passive tips clear of '+label,async()=>{
    const {game:g,frame,listeners,elements:{prompt,hint,stick}}=await boot({
      coarse:true,audio:{innerWidth:480,innerHeight:280}
    });
    g.s.ix=ix;
    if(act==='vault'){g.floor.open[ix]=true;g.refresh();}
    Object.assign(g.p,{x,y,yaw});
    frame(80);frame(80);
    assert.equal(g.nearby()?.act,act);
    assert.ok(prompt.innerHTML.includes('aria-label="'+label+'"'));
    assert.match(prompt.innerHTML,/class="interact loot-search"/);
    assert.equal(hint.innerHTML,'','Movement tutorial would cover the button');
    const touch=(type,pointerId,timeStamp)=>listeners[type]({
      type,pointerId,pointerType:'touch',button:0,timeStamp,clientX:80,clientY:180,
      target:{closest:()=>null}
    });
    touch('pointerdown',1,0);touch('pointerup',1,70);touch('pointerdown',2,190);
    frame(80);frame(80);
    assert.equal(stick.className,'sneak');
    assert.equal(hint.innerHTML,'');
    assert.ok(prompt.innerHTML.includes('aria-label="'+label+'"'));
    listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
    frame(80);
    assert.equal(prompt.innerHTML,'');
    assert.equal(hint.innerHTML,act==='barrel'?'Supplies already searched':'Moving quietly');
  });
}

test('Roomy touch and keyboard layouts keep the sneak hint beside loot',async()=>{
  for(const [coarse,innerWidth,innerHeight] of [[true,844,390],[true,320,568],[false,480,280]]){
    const {game:g,frame,listeners,elements:{prompt,hint}}=await boot({coarse,audio:{innerWidth,innerHeight}});
    Object.assign(g.p,{x:33.23,y:59.05,yaw:Math.PI/2});
    listeners.keydown({key:'c',preventDefault(){}});
    frame(80);frame(80);
    assert.match(prompt.innerHTML,/Search supplies/);
    assert.equal(hint.innerHTML,'Moving quietly');
  }
});
