'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const hz of [30,60,144])test('East aisle arrows intercept the fleeing King before the exit at '+hz+' Hz',async()=>{
  const {game:g,frame,elements,listeners}=await boot();
  g.floor.lever=true;
  g.command('travel',2);
  const king=g.goblinKing;
  g.s.ix=king.ix;
  Object.assign(g.p,{x:53.28,y:16.36,yaw:-Math.PI/18,stamina:5});
  g.alert(king.ix);
  king.hp=1;
  g.rng=()=>.8;
  g.checkKingMorale(king);
  const exit=king.flee;
  const guard=g.floor.foes[king.ix].find(m=>m.key==='goblinBoss');
  Object.assign(guard,{x:52.81,y:16.82,cd:1,recovery:.5});
  const keys={w:'↑↗↖',d:'↗→↘',s:'↘↓↙',a:'↙←↖',Shift:'↑↗→↘↓↙←↖'};
  const held=new Set();
  for(let i=0;i<hz*4&&king.flee;i++){
    frame(1000/hz);
    const arrow=elements.hint.innerHTML.match(/[↑↗→↘↓↙←↖]/)?.[0];
    for(const [key,arrows] of Object.entries(keys)){
      const press=arrows.includes(arrow);
      if(press===held.has(key))continue;
      if(press)held.add(key);else held.delete(key);
      const type=press?'keydown':'keyup';
      listeners[type]({type,key,preventDefault(){}});
    }
  }
  assert.ok(king.cornered);
  assert.ok(king.y>exit.y+1);
  assert.ok(Math.hypot(g.p.x-king.x,g.p.y-king.y)<1.2);
});
