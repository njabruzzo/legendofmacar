'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);

for(const blank of [false,true])for(let n=1;n<=10;n++)test('Restore ruby battle on floor '+n+', blank key='+blank,()=>{
  const game=new Expedition(book,null,()=>.5);
  for(let i=2;i<=n;i++){game.floor.lever=true;game.travel(i);}
  const door=game.rooms.find(r=>r.action==='door');
  game.s.ix=door.ix;
  game.s.look=null;
  game.use();
  const foes=game.floor.foes[door.ix];
  foes[0].hp=1;
  for(const foe of foes){
    if(blank)foe.key=n%2?'':'  ';
    else delete foe.key;
  }
  const g=reload(game);
  const group=g.floor.foes[door.ix];
  assert.equal(group[0].hp,1);
  assert.equal(g.active(door),'door');
  for(const foe of group)foe.hp=0;
  g.cleanup();
  assert.equal(g.active(door),'lever');
  assert.equal(reload(g).active(door),'lever');
  g.s.ix=door.ix;
  g.s.look=null;
  g.use();
  assert.equal(reload(g).floor.lever,true);

  for(const field of ['art','name','guard']){
    const altered=JSON.parse(JSON.stringify(game.s));
    delete altered.floors[n].foes[door.ix][0][field];
    const uncertain=new Expedition(book,altered,()=>.5);
    assert.equal(uncertain.floor.foes[door.ix][0].guard,false);
  }
});
