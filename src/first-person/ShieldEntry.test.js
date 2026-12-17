'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {fresh}=require('./Underworld.test');
const boot=require('./PlayHarness');

for(const hz of [30,60,120])test('Precast shield survives a save on the first combat frame at '+hz+' Hz',async()=>{
  const id='legendofmacar.underworld.book1.v2';
  const data=new Map();
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  async function resume(){
    const h=await boot({localStorage});
    h.game.rng=()=>.75;
    h.frame();
    return h;
  }
  const g=fresh();
  g.s.ix=12;
  Object.assign(g.p,{x:34,y:16,yaw:Math.PI/2});
  g.s.party[3].up=true;
  g.floor.looted.push(3);
  g.s.focus=2;
  data.set(id,JSON.stringify(g.s));
  let h=await resume();
  h.game.command('power',3);
  h.listeners.keydown({key:'w',preventDefault(){}});
  for(let i=0;i<2*hz&&!h.game.s.combat;i++)h.frame(1000/hz);
  assert.ok(h.game.s.combat);
  const expected=h.game.timers.shield;
  h.listeners.pagehide({});
  h=await resume();
  assert.ok(expected>2);
  assert.equal(h.game.timers.shield,expected);
  assert.equal(h.game.s.focus,1);
});
