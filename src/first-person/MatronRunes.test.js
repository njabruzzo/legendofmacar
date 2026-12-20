'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Levitating Matron blocks offensive runes but leaves Shield wall available, touch='+coarse,async()=>{
  const {game:g,listeners,elements}=await boot({coarse});
  for(let n=2;n<=5;n++){g.floor.lever=true;g.travel(n);}
  const m=g.mobs.find(foe=>foe.key==='drowMatron');
  g.s.ix=m.ix;
  Object.assign(g.p,{x:m.x,y:m.y+4,yaw:0});
  for(const hero of g.s.party)hero.up=true;
  g.alert(m.ix);
  m.hp=1;
  g.callGallery(m);
  assert(g.suspended(m)&&g.aim(g.runeReach)===m);
  const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  const modal=elements.modal,focus=g.s.focus;
  const escort=g.mobs.find(foe=>foe.ix===m.ix&&foe.key==='drow');
  g.p.yaw=Math.atan2(escort.x-g.p.x,g.p.y-escort.y);
  assert.equal(g.aim(g.runeReach),escort);
  click('powers');
  assert.doesNotMatch(modal.innerHTML,/Matron to land/);
  assert.doesNotMatch(modal.innerHTML,/data-cmd="power" data-arg="0"[^>]* disabled/);
  click('close');
  g.p.yaw=0;
  click('hero','2');
  assert.match(modal.innerHTML,/data-cmd="power" data-arg="2"[^>]* disabled/);
  click('power','2');
  assert(modal.open);
  assert.equal(g.s.focus,focus);
  click('close');
  click('hero','3');
  assert.match(modal.innerHTML,/data-cmd="power" data-arg="3"[^>]*>/);
  assert.doesNotMatch(modal.innerHTML,/data-cmd="power" data-arg="3"[^>]* disabled/);
  click('close');
  click('powers');
  assert.match(modal.innerHTML,/Matron to land/);
  for(let i=0;i<5;i++){
    const button=modal.innerHTML.match(new RegExp('data-cmd="power" data-arg="'+i+'"[^>]*>'));
    assert(button);
    assert.equal(button[0].includes(' disabled'),i<3);
  }
  if(coarse)click('power','0');
  else listeners.keydown({key:'1',preventDefault(){}});
  assert(modal.open);
  assert.equal(g.s.focus,focus);
  click('power','3');
  assert(g.timers.shield>0);
  assert.equal(g.s.focus,focus-1);
  g.galleryStep(g.galleryStrike.remaining,g.timers);
  g.timers.swing=0;
  click('powers');
  assert.doesNotMatch(modal.innerHTML,/Matron to land/);
  assert.doesNotMatch(modal.innerHTML,/data-cmd="power" data-arg="0"[^>]* disabled/);
  click('power','0');
  assert.equal(g.s.focus,focus-2);
});
