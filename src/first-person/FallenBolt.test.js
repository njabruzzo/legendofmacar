'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const book=require('../campaign/maps/campaign-levels.json');
const {Expedition}=require('./Underworld');
const copy=g=>JSON.parse(JSON.stringify(g.s));
const load=state=>new Expedition(book,state,()=>.45);
function flight(hz,blessed,pending=false){
  const g=load(null);
  for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
  const m=g.shaman;
  g.s.ix=m.ix;
  Object.assign(g.p,{x:m.x+4,y:m.y,yaw:-Math.PI/2});
  g.alert(m.ix);
  for(let i=0;i<hz*6&&!g.shots.length;i++)g.tick(1/hz);
  assert.equal(g.shots[0].owner,m);
  assert.equal(g.aim(14),m);
  m.blessed=blessed;
  if(pending){m.hp=0;return g;}
  m.hp=1;
  g.command('power',0);
  assert.ok(!g.shaman);
  assert.ok(g.incoming().seconds>.7);
  return g;
}

for(const hz of [30,60,120])test('Fallen shaman’s bolt keeps its deadline and Bless expiry at '+hz+' Hz',()=>{
  for(const grace of [.2,2]){
    const uninterrupted=flight(hz,grace);
    const xp=uninterrupted.s.xp,count=uninterrupted.floor.remains.length;
    const first=load(copy(uninterrupted));
    assert.equal(first.incoming().seconds,uninterrupted.incoming().seconds);
    for(let i=0;i<hz/2;i++)first.tick(1/hz);
    const second=load(copy(first));
    assert.equal(second.incoming().seconds,first.incoming().seconds);
    for(const g of [uninterrupted,second]){
      assert.ok(!g.shaman);
      assert.ok(g.shots[0].owner.hp<=0);
      const receive=g.receive.bind(g),rolls=[];
      g.receive=(owner,...args)=>{
        const outcome=receive(owner,...args);
        if(owner.key==='orcShaman')rolls.push(g.s.log[0]);
        return outcome;
      };
      for(let i=0;i<hz;i++)g.tick(1/hz);
      assert.equal(rolls.length,1);
      assert.match(rolls[0],grace<1?/10 \+ 4/:/10 \+ 5/);
      assert.equal(g.s.xp,xp);
      assert.equal(g.floor.remains.length,count);
      assert.equal(g.floor.remains.at(-1).flight,undefined);
      assert.equal(load(copy(g)).shots.length,0);
    }
  }
});

test('A forged or repeated release cannot borrow the shaman’s remains',()=>{
  const g=flight(60,1);
  for(const patch of [{fallen:99},{fallen:null},{key:'orcChief'},{serial:2},{sx:0},{ix:0},{life:1}]){
    const saved=copy(g);
    Object.assign(saved.combat.bolts[0],patch);
    assert.equal(load(saved).shots.length,0);
  }
  const repeated=copy(g);
  repeated.combat.bolts.push({...repeated.combat.bolts[0],owner:{damage:'99d99'}});
  assert.equal(load(repeated).shots.length,1);
  const forged=copy(g),b=forged.combat.bolts[0],remains=forged.floors[4].remains;
  forged.combat.bolts.push({...b,fallen:remains.length});
  remains.push(structuredClone(remains[b.fallen]));
  assert.equal(load(structuredClone(forged)).shots.length,1);
  const clone=structuredClone(forged);
  const stamp=clone.floors[4].remains.at(-1).flight;
  stamp.hits++;
  stamp.releases[0].serial++;
  clone.combat.bolts.at(-1).serial++;
  assert.equal(load(clone).shots.length,1,'A patrol cannot have two fallen casters at the same origin');
  const missing=copy(g);
  delete missing.floors[4].remains.at(-1).flight;
  assert.equal(load(missing).shots.length,0);
});

test('A cleared room keeps its last incoming spell through the Play checkpoint loader',async()=>{
  const g=flight(60,2);
  const ix=g.shots[0].ix;
  for(const m of g.floor.foes[ix])m.hp=0;
  g.cleanup();
  assert.equal(g.floor.foes[ix].length,0);
  const raw=JSON.stringify(g.s);
  const {game:h}=await require('./PlayHarness')({localStorage:{
    getItem:key=>key.endsWith('book1.v2')?raw:null,setItem(){}
  }});
  assert.equal(h.floor.foes[ix].length,0);
  assert.equal(h.shots.length,1);
  assert.equal(h.incoming().seconds,g.incoming().seconds);
  for(let i=0;i<60;i++)h.tick(1/60);
  assert.equal(h.shots.length,0);
  assert.ok(!h.s.combat);
  assert.equal(h.s.xp,g.s.xp);
});

for(const hz of [30,60,120])test('Airborne spell crosses a pending shaman defeat at '+hz+' Hz',()=>{
  const g=flight(hz,2,true);
  const deadline=g.incoming().seconds,kills=g.s.kills;
  const first=load(copy(g));
  assert.equal(first.shots.length,1);
  assert.equal(first.incoming().seconds,deadline);
  first.tick(1/hz);
  assert.equal(first.s.kills,kills+1);
  const next=load(copy(first));
  assert.equal(next.shots.length,1);
  assert(Math.abs(next.incoming().seconds-(deadline-1/hz))<1e-8);
  let impacts=0;
  const receive=next.receive.bind(next);
  next.receive=(owner,...args)=>{
    if(owner.key==='orcShaman')impacts++;
    return receive(owner,...args);
  };
  for(let i=0;i<hz;i++)next.tick(1/hz);
  assert.equal(impacts,1);
  assert.equal(next.s.kills,kills+1);
  assert.equal(load(copy(next)).shots.length,0);
});

test('A pending defeat cannot transfer a spell to unrelated remains',()=>{
  const g=flight(60,2,true);
  g.shaman.art='rat';
  assert.equal(load(copy(g)).shots.length,0);
});

for(const hz of [30,60,144])test('A padded model key keeps the fallen caster’s flight at '+hz+' Hz',async()=>{
  const g=flight(hz,1);
  const saved=copy(g),body=saved.floors[4].remains.at(-1);
  const art=body.art;
  body.art=' '+art+' ';
  const raw=JSON.stringify(saved);
  const {game:r}=await require('./PlayHarness')({localStorage:{
    getItem:k=>k.endsWith('book1.v2')?raw:null,setItem(){}
  }});
  assert.equal(r.corpses.at(-1).art,art);
  assert.equal(r.floor.remains.at(-1).art,body.art);
  assert.equal(r.shots.length,1);
  assert.equal(r.incoming().seconds,g.incoming().seconds);
  let hits=0;
  r.receive=owner=>{if(owner.key==='orcShaman')hits++;};
  for(let i=0;i<hz;i++)r.tick(1/hz,{});
  assert.equal(hits,1);
  assert.equal(load(copy(r)).shots.length,0);
  for(const bad of ['goblin','  ',{toString:null}]){
    body.art=bad;
    assert.equal(load(structuredClone(saved)).shots.length,0);
  }
});
