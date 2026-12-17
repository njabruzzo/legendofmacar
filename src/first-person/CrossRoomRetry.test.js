'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const boot=require('./PlayHarness');

for(const hz of [30,60,120])test('Cross-room retry restores the Ruby Door after two reloads at '+hz+' Hz',async()=>{
  const dt=1000/hz;
  const id='legendofmacar.underworld.book1.v2';
  const data=new Map();
  const localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
  async function resume(){
    const h=await boot({localStorage});
    h.game.rng=()=>.75;
    h.frame();
    return h;
  }
  const initial=fresh();
  initial.s.ix=12;
  Object.assign(initial.p,{x:34,y:16,yaw:Math.PI/2});
  initial.s.party[0].hp=1;
  data.set(id,JSON.stringify(initial.s));

  const checkpoint=JSON.stringify(fresh(17).s);
  data.set(id+'.checkpoint',checkpoint);
  const walk=await resume();
  walk.listeners.keydown({key:'w',preventDefault(){}});
  for(let i=0;i<hz*3&&!walk.game.s.combat;i++)walk.frame(dt);
  assert.ok(walk.game.s.combat);
  assert.equal(walk.game.s.ix,12);
  for(let i=0;i<hz&&walk.game.s.ix===12;i++)walk.frame(dt);
  walk.listeners.keyup({key:'w'});
  assert.equal(walk.game.s.ix,7);
  walk.listeners.pagehide({});

  const fight=await resume();
  assert.equal(fight.game.s.ix,7);
  assert.ok(fight.game.s.combat);
  for(let i=0;i<hz*22&&!fight.game.s.dead;i++)fight.frame(dt);
  assert.ok(fight.game.s.dead);
  fight.listeners.pagehide({});

  const fallen=await resume();
  assert.ok(fallen.game.s.dead);
  fallen.listeners.click({target:{closest:()=>({dataset:{cmd:'retry'}})},detail:0});
  assert.equal(data.get(id+'.checkpoint'),checkpoint);
  const saved=JSON.parse(data.get(id));
  for(const state of [fallen.game.s,saved]){
    assert.ok(!state.dead&&!state.combat);
    assert.equal(state.ix,12);
    assert.equal(state.eye.x,34);
    assert.equal(state.eye.y,16);
    assert.equal(state.party[0].hp,1);
  }
});
