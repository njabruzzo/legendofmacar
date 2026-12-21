'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const far of [false,true]){
  test('Tracking in Spells, touch='+coarse+', distant='+far,async()=>{
    const {game:g,elements,listeners}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    const key=key=>listeners.keydown({key,preventDefault(){}});
    const cast=i=>coarse?click('power',String(i)):key(String(i+1));
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const [foe]=g.mobs;
    Object.assign(foe,{x:g.p.x,y:g.p.y-5,mode:'chase'});
    for(const member of g.s.party)member.up=true;
    g.s.party[0].hp--;
    g.s.combat={round:1};
    g.toggleLock();
    assert.equal(g.locked,foe);
    if(far)foe.y=g.p.y-15;
    else foe.x+=2.5;
    const focus=g.s.focus;
    click('powers');
    const modal=elements.modal;
    for(let i=0;i<5;i++){
      const button=modal.innerHTML.match(new RegExp('data-cmd="power" data-arg="'+i+'"[^>]*'));
      assert.equal(button[0].includes(' disabled'),i<3);
    }
    assert.match(modal.innerHTML,far?/within 14 m/:/finish tracking/);
    cast(0);
    assert.ok(modal.open);
    assert.equal(g.s.focus,focus);
    cast(far?4:3);
    assert.ok(!modal.open);
    assert.equal(g.s.focus,focus-1);
  });
}

for(const release of ['align','unlock','defeat'])test('Offensive runes return after '+release,async()=>{
  const {game:g,elements,listeners}=await boot();
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  g.mobs=[];
  g.spawn(0,['orc','goblin'],false);
  const [orc,goblin]=g.mobs;
  Object.assign(orc,{x:g.p.x,y:g.p.y-5});
  Object.assign(goblin,{x:g.p.x+2,y:g.p.y-2});
  g.toggleLock();
  assert.equal(g.locked,orc);
  orc.x+=2.5;
  goblin.x=g.p.x;
  click('powers');
  assert.match(elements.modal.innerHTML,/finish tracking/);
  click('close');
  if(release==='unlock')g.toggleLock();
  if(release==='defeat')orc.hp=0;
  if(release==='align')for(let i=0;i<12;i++)g.track(.02);
  click('powers');
  assert.doesNotMatch(elements.modal.innerHTML,/finish tracking|data-cmd="power" data-arg="0"[^>]* disabled/);
  const focus=g.s.focus;
  listeners.keydown({key:'1',preventDefault(){}});
  assert.equal(g.s.focus,focus-1);
});
