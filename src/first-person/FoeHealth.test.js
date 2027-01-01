'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function encounter(fields,floor=1){
  const g=fresh();
  for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
  const door=g.rooms.find(r=>r.action==='door');
  g.spawn(door.ix,[g.data.rubyGuardian.key],true);
  const guardian=g.mobs.find(m=>m.guard);
  assert(guardian);
  Object.assign(guardian,fields);
  const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
  return [restored,restored.mobs.find(m=>m.guard)];
}

test('A damaged health value cannot unlock the ruby lever or make its guardian immortal',()=>{
  for(const hp of [null,undefined,1e30,'  ','3.5','damaged',{toString:null}]){
    const [g,m]=encounter({hp,max:37});
    const xp=g.s.xp;
    g.cleanup();
    assert(!g.floor.guard);
    assert.equal(g.s.xp,xp);
    assert.equal(m.hp,37);
    m.hp-=37;
    g.cleanup();
    assert(g.floor.guard);
    assert.equal(g.s.xp,xp+m.xp);
    g.cleanup();
    assert.equal(g.s.xp,xp+m.xp);
  }
});

test('Restore wounds and recorded defeats without refilling valid health',()=>{
  for(const hp of [3,'3',' 03 ',0,' 0 ',-2,' -2 ']){
    const [g,m]=encounter({hp,max:null});
    assert.equal(m.hp,Number(hp));
    assert(m.max>=3);
    g.cleanup();
    assert.equal(!!g.floor.guard,Number(hp)<=0);
  }
});

for(const hp of [0,' 0 '])for(let floor=1;floor<=10;floor++)test('Resolve the saved guardian defeat outside combat on floor '+floor+', hp='+JSON.stringify(hp),()=>{
  const [g,m]=encounter({hp,mode:'idle',x:{toString:null}},floor);
  assert(!g.s.combat);
  const {kills,xp}=g.s;
  g.tick(.02);
  assert(g.floor.guard);
  assert(!g.s.combat);
  assert.equal(g.s.kills,kills+1);
  assert.equal(g.s.xp,xp+m.xp);
  assert.equal(g.floor.remains.length,1);
  const next=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
  next.tick(.02);
  assert(next.floor.guard);
  assert.equal(next.s.kills,kills+1);
  assert.equal(next.s.xp,xp+m.xp);
  assert.equal(next.floor.remains.length,1);
});
