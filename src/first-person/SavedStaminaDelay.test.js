'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const ticks of [0,17,34])test('Reload matches uninterrupted stamina after '+ticks+' ticks',async()=>{
  const data=new Map();
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const h=await boot({localStorage});
  const g=h.game;
  g.p.stamina=22;
  g.dodge();
  for(let i=0;i<ticks;i++)g.tick(.02);
  h.listeners.pagehide({});
  const {game:loaded}=await boot({localStorage});
  assert.equal(loaded.p.stamina,g.p.stamina);
  for(let i=0;i<40;i++){
    loaded.tick(.02);
    g.tick(.02);
    assert.equal(loaded.p.stamina,g.p.stamina);
  }
  assert.equal(loaded.s.regenSeconds,undefined);
});

test('Invalid stamina delay cannot prevent recovery',async()=>{
  const data=new Map();
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const h=await boot({localStorage});
  h.game.s.regenSeconds=999;
  h.game.p.stamina=0;
  h.listeners.pagehide({});
  const {game}=await boot({localStorage});
  game.tick(.02);
  assert(game.p.stamina>0);
  assert.equal(game.s.regenSeconds,undefined);
});
