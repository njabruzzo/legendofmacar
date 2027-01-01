'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const boot=require('./PlayHarness');

async function resume(state){
  const raw=JSON.stringify(state);
  return (await boot({localStorage:{getItem:k=>k.endsWith('book1.v2')?raw:null,setItem(){}}})).game;
}
function casting(hz){
  const g=fresh();
  g.spawn(0,['goblinShaman'],false);
  const m=g.floor.foes[0][0];
  Object.assign(m,{x:g.p.x,y:g.p.y-3,mode:'chase',aim:Math.PI,attack:'Cast',wind:.1,duration:.84,casting:true});
  g.s.combat={round:1};
  g.mobs=[m];
  for(let i=0;i<hz/5;i++)g.tick(1/hz,{});
  return g;
}
for(const hz of [30,60,120])test('A launched spell keeps its warning and lands once across reloads at '+hz+' Hz',async()=>{
  const g=casting(hz),time=g.incoming().seconds;
  assert(time>.34&&time<.36);
  let r=await resume(g.s);
  assert.equal(r.shots.length,1);
  assert.equal(r.incoming().seconds,time);
  for(let i=0;i<hz/5;i++)r.tick(1/hz,{});
  r=await resume(r.s);
  assert(Math.abs(r.incoming().seconds-(time-.2))<1e-8);
  let hits=0;
  r.receive=owner=>{assert.equal(owner,r.floor.foes[0][0]);hits++;};
  for(let i=0;i<hz/2;i++)r.tick(1/hz,{});
  assert.equal(hits,1);
  assert.equal((await resume(r.s)).shots.length,0);
});

test('Malformed or repeated flights cannot add a second hit or substitute a caster',async()=>{
  const saved=JSON.parse(JSON.stringify(casting(60).s));
  const [b]=saved.combat.bolts;
  assert(!Object.hasOwn(b,'owner'));
  for(const invalid of [null,{...b,serial:0},{...b,key:'orc'},{...b,life:4},{...b,vx:99},{...b,z:1e30}]){
    saved.combat.bolts=[invalid];
    assert.equal((await resume(saved)).shots.length,0);
  }
  saved.combat.bolts=[b,b];
  assert.equal((await resume(saved)).shots.length,1);
});

for(const action of ['dodge','shield'])test('Reload preserves '+action+' against an imminent bolt',async()=>{
  const g=casting(60);
  for(let i=0;i<16;i++)g.tick(1/60,{});
  if(action==='dodge')g.dodge(0,1);
  else{
    g.s.party[3].up=true;
    g.command('power',3);
  }
  const r=await resume(g.s);
  const hp=r.s.party[0].hp;
  assert.equal(r.shots.length,1);
  assert.equal(r.incoming(),null);
  r.roll=()=>20;
  for(let i=0;i<20;i++)r.tick(1/60,{});
  assert.equal(r.shots.length,0);
  assert.equal(r.s.party[0].hp,hp);
});

for(const hz of [30,60,120])test('A text windup launches exactly once at '+hz+' Hz',async()=>{
  const g=fresh();
  g.spawn(0,['goblinShaman'],false);
  const m=g.floor.foes[0][0];
  Object.assign(m,{x:g.p.x,y:g.p.y-3,mode:'chase',aim:String(Math.PI),
    attack:'Cast',wind:' 0.1 ',duration:'0.84',casting:true});
  g.s.combat={round:1};
  const committed=await resume(g.s);
  assert.equal(committed.floor.foes[0][0].wind,.1);
  for(let i=0;i<hz/5;i++)committed.tick(1/hz,{});
  assert.equal(committed.shots.length,1);
  const flying=await resume(committed.s);
  let impacts=0;
  flying.receive=()=>{impacts++;};
  for(let i=0;i<hz/2;i++)flying.tick(1/hz,{});
  assert.equal(impacts,1);
  assert.equal(flying.shots.length,0);
});
