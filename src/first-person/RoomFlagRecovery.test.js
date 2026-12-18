'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

test('Malformed room flags recover the backup before combat or exploration writes',async()=>{
  const {game}=await boot();
  game.s.xp=123;
  const backup=JSON.stringify(game.s);
  for(const field of ['open','vaults','traps','awake']){
    for(const bad of [false,1,'broken']){
      const state=JSON.parse(backup);
      state.xp=456;
      state.floors[state.n][field]=bad;
      const raw=JSON.stringify(state);
      const data=new Map([[id,raw],[id+'.safe',backup]]);
      const {game:g}=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
      assert.equal(data.get(id+'.recovery'),raw);
      assert.equal(g.s.xp,123);
      assert.equal(typeof g.floor[field],'object');
      const foe=g.mobs.find(m=>!m.guard);
      assert.ok(foe);
      g.alert(foe.ix);
      assert.equal(g.floor.awake[foe.ix],true);
    }
  }
});

test('A broken corpse list on a different floor cannot crash a return journey',async()=>{
  const {game}=await boot();
  game.floor.lever=true;
  game.travel(2);
  assert.equal(game.s.n,2);
  const backup=JSON.stringify(game.s);
  game.s.floors[1].remains={};
  const raw=JSON.stringify(game.s);
  const data=new Map([[id,raw],[id+'.safe',backup]]);
  const {game:g}=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
  assert.equal(data.get(id+'.recovery'),raw);
  assert.equal(g.s.n,2);
  g.travel(1);
  assert.equal(g.s.n,1);
  assert.ok(Array.isArray(g.corpses));
});
