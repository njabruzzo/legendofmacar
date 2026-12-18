'use strict';
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const reload of [false,true]){
  let g=fresh();
  g.s.ix=12;
  Object.assign(g.p,{x:28,y:16});
  Object.assign(g.mobs[0],{x:30,y:16});
  g.alert(7);
  g.tick(.02,{});
  assert.equal(g.mobs[0].mode,'return');
  assert.equal(g.s.combat,null);
  if(reload)g=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
  const m=g.mobs[0];
  const log=g.s.log.slice();
  for(let i=0;i<100;i++){
    g.tick(.02,{});
    assert.ok(!g.fx.battle,'Repeated initiative on return');
  }
  assert.deepEqual(g.s.log,log);
  assert.ok(m.x>32,'Goblin should move home');
  Object.assign(g.p,{x:31.5,y:16});
  g.tick(.02,{});
  assert.equal(m.mode,'chase');
  assert.ok(g.s.combat);
}

const returning=fresh();
returning.s.ix=12;
Object.assign(returning.p,{x:32,y:16});
const goblin=returning.mobs[0];
Object.assign(goblin,{x:30,y:16,mode:'return'});
returning.tick(.02,{});
assert.equal(goblin.mode,'return');
assert.ok(!returning.fx.battle);
assert.ok(goblin.x>30);
