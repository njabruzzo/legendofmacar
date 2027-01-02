'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const hz of [30,60,120])test('Pordum waits for his visible fighting pose at '+hz+' Hz',()=>{
  const g=fresh();
  g.rng=()=>.95;
  g.command('use');
  assert.equal(g.revivals.length,1);
  g.mobs=[];
  g.spawn(0,['goblin'],false);
  g.alert(0);
  const m=g.mobs[0];
  Object.assign(m,{x:g.p.x,y:g.p.y-1.6,sx:g.p.x,sy:g.p.y-1.6,hp:100,max:100,cd:10});
  for(let i=0;i<hz*1.4;i++){
    g.tick(1/hz);
    assert(!g.company[0]?.wind,'Hidden actor began winding up during the rise');
    assert.equal(m.hp,100);
  }
  assert.equal(g.revivals.length,0);
  g.tick(1/hz);
  assert(g.company[0].wind>0);
  for(let i=0;i<hz*.6;i++)g.tick(1/hz);
  assert(m.hp<100);
});

const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const hz of [30,60,144])test('Combat reload keeps the remaining awakening delay at '+hz+' Hz',()=>{
  const g=fresh();
  g.command('use');
  g.mobs=[];
  g.spawn(0,['goblin'],false);
  g.alert(0);
  Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-1.6,sx:g.p.x,sy:g.p.y-1.6,hp:100,max:100,cd:10});
  for(let i=0;i<Math.floor(hz*.2);i++)g.tick(1/hz);
  const reload=run=>new Expedition(book,JSON.parse(JSON.stringify(run.saveSnapshot())),()=>.95);
  let h=reload(g);
  assert.equal(h.revivals.length,0);
  for(let i=0;i<hz*1.5;i++){
    if(i===Math.floor(hz*.5))h=reload(h);
    g.tick(1/hz);
    h.tick(1/hz);
    assert.equal(h.company[0].wind||0,g.company[0].wind||0,'frame '+i);
    assert.equal(h.s.xp,g.s.xp);
    assert(!h.fx.speech);
  }
  assert(h.company[0].wind>0);
  assert(!h.s.combat.kinArrival);
});

const boot=require('./PlayHarness');
for(const key of ['pordoom','fendur','orbo','talpor']){
  test(key+' cannot attack early after leaving the page during awakening',async()=>{
    const data=new Map();
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const {game:g,listeners}=await boot({localStorage});
    const xp=g.s.xp;
    const body=g.items.find(item=>item.act===key);
    Object.assign(g.p,{x:body.x,y:body.y+1.2,yaw:0});
    g.command('use');
    assert.equal(g.revivals.length,1);
    g.mobs=[];
    g.spawn(0,['goblin'],false);
    Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-1.6,sx:g.p.x,sy:g.p.y-1.6,hp:100,max:100,cd:10});
    g.alert(0);
    g.s.combat.kin=[0,0,0,0,0];
    listeners.pagehide({});
    const {game:h}=await boot({localStorage});
    for(let i=0;i<84;i++){
      h.tick(1/60);
      assert(!h.company[0]?.wind);
      assert(!h.fx.speech);
    }
    assert.equal(h.s.xp,xp+250);
    assert.equal(h.mobs[0].hp,100);
    assert(!h.s.combat.kinArrival);
  });
}

test('Malformed arrival delays cannot keep a recruited brother out of combat',()=>{
  const g=fresh();
  g.command('use');
  g.mobs=[];
  g.spawn(0,['goblin'],false);
  g.alert(0);
  for(const bad of [-1,1.5,'1',null,{}]){
    const state=JSON.parse(JSON.stringify(g.saveSnapshot()));
    state.combat.kinArrival=[0,bad,1];
    const h=new Expedition(book,state,()=>.5);
    assert(!h.s.combat.kinArrival);
  }
});
