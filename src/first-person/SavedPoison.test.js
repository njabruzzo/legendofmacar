'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

async function poisoned(){
  const data=new Map();
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const {game:g,frame,listeners}=await boot({localStorage});
  frame(2600);
  const safe=data.get(id+'.safe');
  g.dice=()=>1;
  // Force the attack roll and poison save independently.
  let first=true;
  g.roll=()=>{if(first){first=false;return 20;}return 1;};
  g.receive({key:'spider',name:'Spider',damage:'1d4',x:g.p.x,y:g.p.y-1});
  assert.equal(g.timers.poison,4);
  frame(2600);
  listeners.pagehide({});
  return {g,data,safe,localStorage};
}

test('Lingering poison keeps the pre-fight retry and resumes without resetting damage',async()=>{
  const {g,data,safe,localStorage}=await poisoned();
  assert.equal(data.get(id+'.safe')===safe,true);
  const {game,frame,listeners}=await boot({localStorage});
  assert.equal(game.timers.poison,g.timers.poison);
  const hp=game.s.party[0].hp;
  frame(50);
  for(let i=0;i<21;i++)frame(100);
  assert.equal(game.s.party[0].hp,hp-2);
  listeners.pagehide({});
  const h=await boot({localStorage});
  assert.equal(h.game.timers.poison,game.timers.poison);
  assert.equal(JSON.parse(data.get(id))._retry.kind,'beforeFight');
  h.game.command('camp');
  assert.equal(h.game.timers.poison,0);
  assert.equal(h.game.s.poisonSeconds,undefined);
});

test('Invalid poison timers cannot harm a resumed party',async()=>{
  const {safe}=await poisoned();
  for(const poisonSeconds of [-1,4.1,'4',{}]){
    const raw=JSON.stringify({...JSON.parse(safe),poisonSeconds});
    const {game}=await boot({localStorage:{getItem:k=>k===id?raw:null,setItem(){}}});
    assert.equal(game.timers.poison,0);
    assert.equal(game.s.poisonSeconds,undefined);
  }
});

test('A lethal final dose retries from before the bite',async()=>{
  const {data,safe,localStorage}=await poisoned();
  const state=JSON.parse(data.get(id));
  state.party[0].hp=2;
  state.poisonSeconds=.02;
  data.set(id,JSON.stringify(state));
  const h=await boot({localStorage});
  h.frame(50);h.frame(70);
  assert(h.game.s.dead);
  assert.equal(data.get(id+'.safe'),safe);
  h.listeners.click({detail:1,target:{closest:()=>({dataset:{cmd:'retry'}})}});
  assert.equal(h.game.s.party[0].hp,JSON.parse(safe).party[0].hp);
  assert.equal(h.game.timers.poison,0);
});

test('Missing poison retry metadata cannot replace a good safe slot when a second fight starts',async()=>{
  const {data,safe,localStorage}=await poisoned();
  const state=JSON.parse(data.get(id));
  state._retry={kind:'missing',state:null};
  data.set(id,JSON.stringify(state));
  const {game:g,listeners}=await boot({localStorage});
  g.mobs=[];
  g.spawn(0,['orc'],false);
  Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-1.6});
  listeners.keydown({key:'1',preventDefault(){}});
  assert(g.s.combat);
  assert.equal(data.get(id+'.safe')===safe,true);
});

for(const hz of [30,50,60,120,144])test('Poison lands at two and four seconds across reloads at '+hz+' Hz',async()=>{
  const {safe}=await poisoned();
  let state=JSON.stringify({...JSON.parse(safe),poisonSeconds:4});
  const hits=[];
  for(let second=0;second<4;second++){
    const {game}=await boot({localStorage:{getItem:key=>key===id?state:null,setItem(){}}});
    for(let i=1;i<=hz;i++){
      const hp=game.s.party[0].hp;
      game.tick(1/hz,{});
      if(game.s.party[0].hp!==hp)hits.push(second*hz+i);
    }
    state=JSON.stringify(game.s);
  }
  assert.deepEqual(hits,[2*hz,4*hz]);
  assert.equal(JSON.parse(state).poisonSeconds,undefined);
});

test('A second fight during poison keeps combat checkpoints out of the safe slot',async()=>{
  const {data,safe,localStorage}=await poisoned();
  const state=JSON.parse(data.get(id));
  data.set(id,safe);
  const engage=async()=>{
    const {game:g,listeners}=await boot({localStorage});
    g.mobs=[];
    g.spawn(0,['orc'],false);
    Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-1.6});
    listeners.keydown({key:'1',preventDefault(){}});
    assert(g.s.combat);
  };
  await engage();
  const fight=JSON.parse(data.get(id));
  assert(fight.combat);
  delete fight._retry;
  state._retry={kind:'checkpoint',state:fight};
  data.set(id,JSON.stringify(state));
  const fallback=data.get(id+'.safe');
  await engage();
  assert.equal(JSON.parse(data.get(id))._retry.kind,'checkpoint');
  assert.equal(data.get(id+'.safe')===fallback,true);
});
