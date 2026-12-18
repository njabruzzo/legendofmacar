'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {fresh}=require('./Underworld.test');
const boot=require('./PlayHarness');

for(const hz of [30,60,120])test('Orbo protection survives consecutive combat reloads at '+hz+' Hz',async()=>{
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
  h.listeners.keydown({key:'w',preventDefault(){}});
  for(let i=0;i<2*hz&&!h.game.s.combat;i++)h.frame(1000/hz);
  assert.ok(h.game.s.combat);
  h.game.command('power',3);
  for(const expected of [4,3.5]){
    for(let i=0;i<hz/2;i++)h.frame(1000/hz);
    h.listeners.pagehide({});
    h=await resume();
    assert.equal(h.game.s.focus,1);
    assert.ok(Math.abs(h.game.timers.shield-expected)<1e-6);
  }
  const saved=JSON.parse(data.get(id));
  for(const invalid of [undefined,-1,0,4.51,'3',true]){
    saved.combat.orboSeconds=invalid;
    data.set(id,JSON.stringify(saved));
    assert.equal((await resume()).game.timers.shield,0);
  }
});

test('A protected gallery impact keeps the remaining shield on immediate reload',()=>{
  const g=fresh();
  for(let n=2;n<=5;n++){
    g.floor.lever=true;
    g.command('travel',n);
  }
  g.s.party[3].up=true;
  g.s.focus=2;
  const matron=g.mobs.find(m=>m.key==='drowMatron');
  Object.assign(g.p,{x:matron.x-1,y:matron.y});
  g.s.ix=matron.ix;
  g.alert(matron.ix);
  matron.hp=1;
  g.callGallery(matron);
  g.command('power',3);
  g.galleryStrike.remaining=.01;
  const hp=g.s.party[0].hp;
  g.tick(.015,{});
  assert.ok(g.galleryImpact&&!g.galleryStrike&&g.s.combat);
  assert.equal(g.s.party[0].hp,hp);
  const remaining=g.timers.shield;
  assert.ok(remaining>4);
  g.reload();
  assert.equal(g.timers.shield,remaining);
});

test('Casting before a fight retains remaining shield and spent focus across reloads',async()=>{
  const id='legendofmacar.underworld.book1.v2';
  let state;
  const resume=async()=> (await boot({localStorage:{getItem:k=>k===id?state:null,setItem(){}}})).game;
  let g=fresh();
  g.s.party[3].up=true;
  g.command('power',3);
  assert.equal(g.s.focus,2);
  for(let i=1;i<=2;i++){
    for(let frame=0;frame<60;frame++)g.tick(1/60,{});
    assert(!g.s.combat);
    state=JSON.stringify(g.s);
    g=await resume();
    assert.equal(g.s.focus,2);
    assert(Math.abs(g.timers.shield-(4.5-i))<1e-6);
  }
  g.command('camp');
  state=JSON.stringify(g.s);
  assert.equal((await resume()).timers.shield,0);
});
