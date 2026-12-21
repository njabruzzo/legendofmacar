'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);

for(let n=1;n<=10;n++)test('Normalize saved artwork before recovering floor '+n+' identities',()=>{
  const game=new Expedition(book,null,()=>.5);
  for(let i=2;i<=n;i++){game.floor.lever=true;game.travel(i);}
  const door=game.rooms.find(r=>r.action==='door');
  game.s.ix=door.ix;
  game.s.look=null;
  game.use();
  const guardian=game.floor.foes[door.ix][0];
  const boss=game.mobs.find(m=>m.boss);
  for(const m of [guardian,boss].filter(Boolean)){
    m.art=' '+m.art+' ';
    delete m.key;
  }
  if(boss)game.floor.boss=true;
  const g=reload(game);
  if(boss){
    assert.equal(g.floor.boss,false);
    assert.ok(g.mobs.some(m=>m.boss&&m.hp>0));
  }
  const group=g.floor.foes[door.ix];
  assert.equal(group[0].guard,true);
  for(const m of group)m.hp=0;
  g.cleanup();
  assert.equal(reload(g).active(door),'lever');
});
