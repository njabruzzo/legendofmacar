'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const ticks of [0,12,30])test('A broken guard recovers on schedule after saving at tick '+ticks,async()=>{
  const data=new Map();
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const h=await boot({localStorage});
  const g=h.game;
  g.rng=()=>0;
  g.spawn(0,['orc'],false);
  const m=g.floor.foes[0][0];
  Object.assign(m,{x:g.p.x,y:g.p.y-1.7,attack:'Slam',mode:'chase',cd:5});
  g.s.combat={round:1};
  g.p.stamina=12;
  g.guarding=true;
  g.receive(m);
  assert(g.timers.stun>0);
  for(let i=0;i<ticks;i++)g.tick(.02);
  h.listeners.pagehide({});
  const {game:loaded}=await boot({localStorage});
  assert.equal(loaded.timers.stun,g.timers.stun);
  if(g.timers.stun){
    loaded.strike();
    assert.equal(loaded.timers.swing,0);
  }
  for(let i=0;i<30;i++)loaded.tick(.02);
  assert.equal(loaded.s.stunSeconds,undefined);
  loaded.strike();
  assert(loaded.timers.swing>0);
});

test('An out-of-range stun cannot lock attacks after loading',async()=>{
  const data=new Map();
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const h=await boot({localStorage});
  h.game.s.stunSeconds=99;
  h.listeners.pagehide({});
  const {game}=await boot({localStorage});
  assert.equal(game.s.stunSeconds,undefined);
  game.strike();
  assert(game.timers.swing>0);
});
