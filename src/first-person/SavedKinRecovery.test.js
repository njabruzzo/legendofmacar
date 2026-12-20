'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const prayer of [false,true])test('Reload keeps the remaining recovery after '+(prayer?'a redundant prayer':'a lost target'),async()=>{
  const data=new Map();
  const localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
  const {game:g,listeners}=await boot({localStorage});
  g.mobs=[];
  g.spawn(0,['goblin','goblin'],false);
  g.s.scout=4;
  g.s.party[4].up=true;
  if(prayer)g.s.party[0].hp=10;
  for(const [i,m] of g.mobs.entries()){
    const x=g.p.x+i*1.7,y=g.p.y-1.8;
    Object.assign(m,{x,y,sx:x,sy:y,cd:5});
  }
  g.alert(0);
  g.s.combat.kin=[0,0,0,0,0];
  g.tick(.01);
  const talpor=g.company.find(a=>a.ally===4);
  assert(talpor.wind>0);
  assert.equal(talpor.restore,prayer);
  if(prayer)g.s.party[0].hp=g.s.party[0].max;
  else{talpor.enemy.hp=0;g.cleanup();}
  for(let i=0;i<82;i++)g.tick(.01);
  assert(Math.abs(talpor.recovery-.36)<1e-8);
  listeners.pagehide({});
  const {game:h}=await boot({localStorage});
  for(const game of [g,h]){
    const actor=game.company.find(a=>a.ally===4);
    for(let i=0;i<35;i++)game.tick(.01);
    assert(!actor.wind,'Restarted before the end of recovery');
    game.tick(.01);
    assert.equal(actor.wind,.72);
  }
});
