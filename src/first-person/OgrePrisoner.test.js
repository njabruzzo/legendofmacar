'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition,bearing,offset}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const restore=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.6);

function cave(){
  const g=fresh();
  for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
  const nest=g.items.find(a=>a.act==='eggs');
  g.s.ix=nest.ix;
  Object.assign(g.p,offset(nest,2,0,-2));
  g.p.yaw=bearing(g.p,nest);
  return g;
}

test('Two orcs guard the eggs. The captive is never a combat target.',()=>{
  const g=cave(),ix=g.s.ix;
  assert.deepEqual(g.floor.foes[ix].map(m=>m.key),['orc','orc']);
  assert(!g.mobs.some(m=>m.key==='ogress'));
  const [guard]=g.floor.foes[ix];
  guard.hp=2;
  g.floor.foes[ix]=[guard,g.monster('ogress')];
  const loaded=restore(g);
  assert.deepEqual(loaded.floor.foes[ix].map(m=>[m.key,m.hp]),[['orc',2]]);
  loaded.command('use');
  assert.match(loaded.message,/guarded/);
});

for(const key of ['ogress',undefined,'  '])test('Legacy captive alone cannot respawn guards or award a kill, key='+JSON.stringify(key),()=>{
  const g=cave(),ix=g.s.ix,prisoner=g.monster('ogress');
  prisoner.key=key;
  g.floor.foes[ix]=[prisoner];
  const {xp,kills,bag:{gp}}=g.s;
  const loaded=restore(g);
  assert.deepEqual(loaded.floor.foes[ix],[]);
  loaded.command('use');
  assert.equal(loaded.s.bag.gp,gp+90);
  const again=restore(loaded);
  again.command('use');
  assert.equal(again.s.bag.gp,gp+90);
  assert.equal(again.s.kills,kills);
  assert.equal(again.s.xp,xp);
  assert.equal(again.floor.cleared.filter(i=>i===ix).length,1);
});
