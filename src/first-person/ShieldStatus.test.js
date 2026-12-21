'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Shield wall reports remaining time without hiding poison, touch='+coarse,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse});
    g.mobs=[];g.spawn(0,['orc'],false);
    Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-2,mode:'chase',cd:8});
    g.s.combat={round:1};
    g.s.party[3].up=true;
    g.timers.poison=2.05;
    frame();
    const hp=g.s.party[0].hp;
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    click('powers');
    click('power','3');
    assert.match(elements.notice.innerHTML,/Shield wall · Enemy attacks blocked/);
    frame(0); // Rebase the animation clock after closing Spells.
    frame(100);
    assert.equal(g.s.party[0].hp,hp-2);
    assert.match(elements.hint.innerHTML,/Shield wall · 4\.4 s · Poisoned/);
    g.timers.shield=.05;
    frame(100);
    assert.match(elements.hint.innerHTML,/Poisoned/);
    assert.doesNotMatch(elements.hint.innerHTML,/Shield wall/);
  });
}

for(const coarse of [false,true])test('Shield wall clears on the expiry frame, touch='+coarse,async()=>{
  const {game:g,frame,elements}=await boot({coarse});
  g.mobs=[];g.spawn(0,['orc'],false);
  Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-2,mode:'chase',cd:8});
  g.s.combat={round:1};
  frame();
  g.timers.shield=.085;
  frame(80);
  assert.match(elements.hint.innerHTML,/Shield wall/);
  frame(6);
  assert.equal(g.timers.shield,0);
  assert.doesNotMatch(elements.hint.innerHTML,/Shield wall/);
});

for(const coarse of [false,true])test('Last poison dose clears while Shield wall remains active, touch='+coarse,async()=>{
  const {game:g,frame,elements}=await boot({coarse});
  g.mobs=[];
  g.spawn(0,['orc'],false);
  Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-2,mode:'chase',cd:8});
  g.s.combat={round:1};
  const hp=g.s.party[0].hp;
  g.timers.shield=1;
  g.timers.poison=.09;
  frame(0);
  frame(80);
  assert.match(elements.hint.innerHTML,/Shield wall .*Poisoned/);
  assert.equal(g.s.party[0].hp,hp);
  frame(11);
  assert.equal(g.s.party[0].hp,hp-2);
  assert.match(elements.hint.innerHTML,/Shield wall/);
  assert.doesNotMatch(elements.hint.innerHTML,/Poisoned/);
  assert.equal(g.s.poisonSeconds,undefined);
});
