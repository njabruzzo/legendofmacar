'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

test('Legacy counters stay numeric after walking, camping and reloading',async()=>{
  const {game}=await boot();
  for(const [input,expected] of [[undefined,0],[null,0],[-3,0],[1.25,0],['broken',0],['17',17],[' 017\t',17],['1 7',0],[' 1e2 ',0],[21,21]]){
    const state={...game.s,days:input,steps:input,kills:input};
    const data=new Map([[id,JSON.stringify(state)]]);
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const h=await boot({localStorage});
    h.frame();
    h.listeners.keydown({key:'w',preventDefault(){}});
    for(let i=0;i<15;i++)h.frame();
    h.listeners.keyup({key:'w'});
    h.game.command('camp');
    assert.equal(h.game.s.days,Math.max(1,expected)+1);
    assert(Number.isSafeInteger(h.game.s.steps)&&h.game.s.steps>expected);
    assert.equal(h.game.s.kills,expected);
    h.listeners.pagehide({});
    const resumed=await boot({localStorage});
    for(const field of ['steps','days','kills'])assert.equal(resumed.game.s[field],h.game.s[field]);
  }
});

for(const day of ['17',' 17 '])test('A decimal day string cannot reset the dragon’s daily breath limit, day='+JSON.stringify(day),async()=>{
  const {game}=await boot();
  for(let n=2;n<=9;n++){
    game.floor.lever=true;
    game.travel(n);
  }
  game.s.days=day;
  Object.assign(game.dragon,{breathDay:17,breathsUsed:3,breathCooldown:0});
  const raw=JSON.stringify(game.s);
  const {game:g}=await boot({localStorage:{getItem:k=>k===id?raw:null,setItem(){}}});
  assert.equal(g.s.n,9);
  assert.equal(g.breathReady,false);
  g.s.days++;
  assert.equal(g.breathReady,true);
});
