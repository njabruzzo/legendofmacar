'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const ticks of [0,12])test('Reload preserves rune recovery without recasting after '+ticks+' ticks',async()=>{
  const data=new Map();
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const h=await boot({localStorage});
  const g=h.game;
  g.s.party[3].up=true;
  g.s.focus=3;
  g.strike(3);
  for(let i=0;i<ticks;i++)g.tick(.02);
  assert.equal(g.s.focus,2);
  assert(g.timers.swing>0);
  h.listeners.pagehide({});
  const {game:loaded}=await boot({localStorage});
  assert.equal(loaded.timers.swing,g.timers.swing);
  assert.equal(loaded.swingKind,'rune');
  loaded.strike(3);
  assert.equal(loaded.s.focus,2);
  assert.match(loaded.message,/before casting/);
  for(let i=0;i<40;i++)loaded.tick(.02);
  assert.equal(loaded.s.castSeconds,undefined);
  loaded.strike(3);
  assert.equal(loaded.s.focus,1);
});

test('Invalid recovery cannot lock controls after loading',async()=>{
  const data=new Map();
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const h=await boot({localStorage});
  h.game.s.castSeconds=99;
  h.listeners.pagehide({});
  const {game}=await boot({localStorage});
  assert.equal(game.timers.swing,0);
  assert.equal(game.s.castSeconds,undefined);
});
