'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

function castShield(listeners,elements,frame){
  const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  click('powers');
  click('power','3');
  assert.match(elements.notice.innerHTML,/Shield wall · Enemy attacks blocked/);
  assert.equal(elements.notice.hidden,false);
  frame(0); // Rebase the animation clock after closing Spells.
}

test('Shield expiry preserves damage in the same notice',async()=>{
  const {game:g,frame,elements,listeners}=await boot();
  g.s.party[3].up=true;
  const command=g.command.bind(g);
  g.command=(cmd,arg)=>{
    command(cmd,arg);
    if(cmd==='power')g.fx.hurt=3;
  };
  castShield(listeners,elements,frame);
  g.timers.shield=.01;
  frame(20);
  assert.equal(g.timers.shield,0);
  assert.equal(elements.notice.hidden,false);
  assert.match(elements.notice.innerHTML,/Enemy attacks blocked\. · −3 HP/);
});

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
    castShield(listeners,elements,frame);
    frame(100);
    assert.equal(g.s.party[0].hp,hp-2);
    assert.match(elements.notice.innerHTML,/Poison · −2 HP/);
    assert.match(elements.hint.innerHTML,/Shield wall · 4\.4 s · Poisoned/);
    g.timers.shield=.05;
    frame(100);
    assert.match(elements.hint.innerHTML,/Poisoned/);
    assert.doesNotMatch(elements.hint.innerHTML,/Shield wall/);
    assert.equal(elements.notice.hidden,false);
    assert.match(elements.notice.innerHTML,/Poison · −2 HP/);
  });

  test('Shield wall cast notice ends with the shield, touch='+coarse,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse});
    g.s.party[3].up=true;
    castShield(listeners,elements,frame);
    g.timers.shield=.085;
    frame(80);
    assert.equal(elements.notice.hidden,false);
    frame(6);
    assert.equal(g.timers.shield,0);
    assert.equal(elements.notice.hidden,true);
  });

  for(const poison of [false,true])test('Eye suppression retires only the shield notice, poison='+poison+', touch='+coarse,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse});
    g.rng=()=>.9;
    for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
    g.s.party[3].up=true;
    g.s.scout=0;
    const m=g.tyrant;
    g.s.ix=m.ix;
    Object.assign(g.p,{x:m.x,y:m.y+4,yaw:0,pitch:0});
    g.alert(m.ix);
    for(let i=0;i<191;i++)g.tick(.02);
    frame(0);
    castShield(listeners,elements,frame);
    if(poison)g.timers.poison=.09;
    for(let i=0;i<7;i++)frame(100);
    assert(g.suppressed&&g.timers.shield>0);
    assert.equal(elements.notice.hidden,!poison);
    if(poison)assert.match(elements.notice.innerHTML,/Poison · −2 HP/);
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
