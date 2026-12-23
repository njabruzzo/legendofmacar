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
