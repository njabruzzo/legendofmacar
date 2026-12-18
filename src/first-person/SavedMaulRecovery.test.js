'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const {timing}=require('./Maul');
const book=require('../campaign/maps/campaign-levels.json');
const fresh=state=>new Expedition(book,state,()=>.91);
const reload=g=>fresh(JSON.parse(JSON.stringify(g.s)));

for(const hz of [30,60,120])test('Reload retains only post-contact maul recovery at '+hz+' Hz',()=>{
  const g=fresh();
  g.mobs=[];g.spawn(0,['orc'],false);
  const m=g.mobs[0];
  Object.assign(m,{x:g.p.x,y:g.p.y-1.8,cd:30,hp:100,max:100});
  g.strike();
  for(let i=0;i<Math.round(timing.contact*hz);i++)g.tick(1/hz);
  assert.equal(g.pendingStrike,null);
  assert(m.hp<100);
  const restored=reload(g);
  assert.equal(restored.timers.swing,g.timers.swing);
  assert.equal(restored.swingKind,'maul');
  assert.equal(restored.pendingStrike,null);
  restored.strike();
  assert.equal(restored.pendingStrike,null);
  restored.tick(.05);
  const again=reload(restored);
  assert.equal(again.timers.swing,restored.timers.swing);
  assert.equal(again.floor.foes[0][0].hp,m.hp);
  for(let i=0;i<hz/2;i++)again.tick(1/hz);
  assert.equal(again.s.maulRecovery,undefined);
  again.strike();
  assert(again.pendingStrike);
});

test('Old and malformed saves cannot manufacture a maul windup',()=>{
  for(const value of [undefined,-1,'0.2',timing.duration,{}]){
    const g=fresh();
    g.s.maulRecovery=value;
    const restored=reload(g);
    assert.equal(restored.timers.swing,0);
    assert.equal(restored.s.maulRecovery,undefined);
  }
});

test('Pagehide saves a missed swing recovery and camp clears it',async()=>{
  const boot=require('./PlayHarness');
  const data=new Map();
  const localStorage={getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v)};
  const {game,frame,listeners}=await boot({localStorage});
  frame(50);
  game.strike();
  frame(120);frame(120);
  assert(game.timers.swing>0&&!game.pendingStrike);
  listeners.pagehide({});
  const {game:loaded}=await boot({localStorage});
  assert.equal(loaded.timers.swing,game.timers.swing);
  loaded.command('camp');
  assert.equal(loaded.s.maulRecovery,undefined);
  assert.equal(loaded.timers.swing,0);
});
