'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function encounter(prayer){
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
    Object.assign(m,{x,y,sx:x,sy:y,cd:5,hp:100,max:100});
  }
  g.alert(0);
  g.s.combat.kin=[0,0,0,0,0];
  return {g,listeners,localStorage};
}

for(const prayer of [false,true])test('Reload keeps the remaining recovery after '+(prayer?'a redundant prayer':'a lost target'),async()=>{
  const {g,listeners,localStorage}=await encounter(prayer);
  g.tick(.01);
  const talpor=g.company.find(a=>a.ally===4);
  assert(talpor.wind>0);
  assert.equal(talpor.restore,prayer);
  if(prayer)g.s.party[0].hp=g.s.party[0].max;
  else{talpor.enemy.hp=0;g.cleanup();}
  // The original target can disappear before the cast reaches contact.
  listeners.pagehide({});
  const resumed=await boot({localStorage});
  const first=resumed.game.company.find(a=>a.ally===4);
  assert.equal(first.wind,talpor.wind);
  assert(!first.enemy||prayer);
  for(let i=0;i<40;i++)resumed.game.tick(.01);
  resumed.listeners.pagehide({});
  const {game:second,listeners:secondListeners}=await boot({localStorage});
  const again=second.company.find(a=>a.ally===4);
  assert(Math.abs(again.wind-.32)<1e-8);
  for(let i=0;i<42;i++)second.tick(.01);
  assert(Math.abs(again.recovery-.36)<1e-8);
  assert.equal(second.floor.foes[0][0].hp,g.floor.foes[0][0].hp);
  for(let i=0;i<82;i++)g.tick(.01);
  assert(Math.abs(talpor.recovery-.36)<1e-8);
  secondListeners.pagehide({});
  const {game:h}=await boot({localStorage});
  for(const game of [g,h]){
    const actor=game.company.find(a=>a.ally===4);
    for(let i=0;i<35;i++)game.tick(.01);
    assert(!actor.wind,'Restarted before the end of recovery');
    game.tick(.01);
    assert.equal(actor.wind,.72);
  }
});

for(const mode of ['return','idle'])test('A committed cast stays on the same foe during '+mode,async()=>{
  const {g,listeners,localStorage}=await encounter(false);
  for(let i=0;i<60;i++)g.tick(.01);
  const caster=g.company.find(a=>a.ally===4);
  const slot=g.floor.foes[0].indexOf(caster.enemy);
  caster.enemy.mode=mode;
  listeners.pagehide({});
  const {game:h}=await boot({localStorage});
  const restored=h.company.find(a=>a.ally===4);
  assert.equal(restored.wind,caster.wind);
  assert.equal(restored.enemy,h.floor.foes[0][slot]);
  for(const game of [g,h]){
    game.rng=()=>.95;
    for(let i=0;i<20;i++)game.tick(.01);
    assert(game.floor.foes[0][slot].hp<100);
    assert.equal(game.floor.foes[0][1-slot].hp,100);
  }
});

test('A returning foe that never resumes pursuit takes no damage at contact',async()=>{
  const {g,listeners,localStorage}=await encounter(false);
  for(let i=0;i<60;i++)g.tick(.01);
  const caster=g.company.find(a=>a.ally===4);
  caster.enemy.mode='return';
  listeners.pagehide({});
  const {game:h}=await boot({localStorage});
  for(const game of [g,h]){
    const actor=game.company.find(a=>a.ally===4);
    assert.equal(actor.enemy.mode,'return');
    // Advance the cast alone so the foe cannot reacquire Macar.
    game.kinStep(.14);
    assert.equal(actor.wind,0);
    assert(actor.recovery>0);
    assert(game.floor.foes[0].every(m=>m.hp===100));
  }
});
