'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const state of ['empty','ready','gaze']){
  test('Out-of-reach maul advice on '+(coarse?'touch':'keyboard')+' with '+state,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    if(state==='gaze'){
      for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
      const m=g.tyrant;
      g.s.ix=m.ix;
      Object.assign(g.p,{x:m.x,y:m.y+5,yaw:0});
      g.alert(m.ix);
      assert(g.suppressed);
    }else{
      g.mobs=[];
      g.spawn(0,['orc'],false);
      Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-4});
      if(state==='empty')g.s.focus=0;
    }
    const focus=g.s.focus;
    if(coarse)listeners.pointerdown({pointerId:1,pointerType:'touch',button:0,
      target:{closest:()=>({dataset:{cmd:'attack'}})}});
    else listeners.keydown({key:'1',preventDefault(){}});
    assert.equal(g.pendingStrike.target,null);
    assert.equal(g.s.focus,focus);
    const notice=elements.notice.innerHTML;
    assert.match(notice,/Move closer/);
    assert.equal(notice.includes('cast a rune'),state==='ready');
    if(state==='empty')assert.match(notice,/block/i);
    if(state==='gaze')assert.match(notice,/blink/i);
  });
}

for(const coarse of [false,true])test('A distant levitating Matron cannot be hit by a rune, touch='+coarse,async()=>{
  const {game:g,listeners,elements}=await boot({coarse});
  for(let n=2;n<=5;n++){g.floor.lever=true;g.travel(n);}
  const m=g.mobs.find(foe=>foe.key==='drowMatron');
  g.s.ix=m.ix;
  Object.assign(g.p,{x:m.x,y:m.y+4,yaw:0});
  m.hp=1;
  g.callGallery(m);
  assert(g.suspended(m)&&g.s.focus>0&&g.aim(g.runeReach)===m);
  if(coarse)listeners.pointerdown({pointerId:1,pointerType:'touch',button:0,
    target:{closest:()=>({dataset:{cmd:'attack'}})}});
  else listeners.keydown({key:'1',preventDefault(){}});
  assert.match(elements.notice.innerHTML,/Wait for the Matron to land/);
});

for(const coarse of [true,false])for(const far of [false,true]){
  test('Maul miss respects the tracked Rune target, touch='+coarse+', far='+far,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    g.mobs=[];
    g.spawn(0,['orc','goblin'],false);
    const [orc,goblin]=g.mobs;
    const {x,y}=g.p;
    Object.assign(orc,{x,y:y-5});
    Object.assign(goblin,{x:x+2,y:y-4});
    g.toggleLock();
    assert.equal(g.locked,orc);
    orc.x+=far?15:2.5;
    goblin.x=x;
    assert.equal(g.runeTarget(),null);
    const focus=g.s.focus;
    if(coarse)listeners.pointerdown({pointerId:1,pointerType:'touch',button:0,
      target:{closest:()=>({dataset:{cmd:'attack'}})}});
    else listeners.keydown({key:'1',preventDefault(){}});
    assert.equal(g.pendingStrike.target,null);
    assert.equal(g.s.focus,focus);
    assert.match(elements.notice.innerHTML,far?/Move closer/:/Wait to cast/);
    assert.doesNotMatch(elements.notice.innerHTML,/cast a rune/);
  });
}
