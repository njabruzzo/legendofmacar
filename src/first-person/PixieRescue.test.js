'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing,offset}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const load=state=>new Expedition(book,JSON.parse(JSON.stringify(state)),()=>.6);

function nest(){
  const g=load(null);
  for(let n=2;n<=3;n++){g.floor.lever=true;g.travel(n);}
  const web=g.items.find(item=>item.act==='pixie');
  g.s.ix=web.ix;
  Object.assign(g.p,offset(web,web.d,0,-2));
  g.p.yaw=bearing(g.p,web);
  return g;
}

test('Stale loot cannot hide the captive or bypass the spiders',()=>{
  const saved=nest(),ix=saved.s.ix;
  saved.floor.looted.push(ix);
  const guarded=load(saved.s);
  assert.equal(guarded.nearby()?.act,'pixie');
  guarded.command('use');
  assert(!guarded.s.flags.dust);
  assert(!guarded.timers.pixie);
  guarded.floor.cleared.push(ix);
  guarded.floor.foes[ix]=[];
  const game=load(guarded.s);
  assert.equal(game.nearby()?.act,'pixie');
  game.command('use');
  assert.equal(game.s.flags.dust,true);
  assert(game.timers.pixie>0);
  assert(!load(game.s).timers.pixie,'Loading a rescued web never replays the flight');
  for(let i=0;i<70;i++)game.tick(.02);
  assert.equal(game.timers.pixie,0);
  assert.equal(game.floor.looted.filter(i=>i===ix).length,1);
  assert(load(game.s).items.some(item=>item.act==='cutWeb'&&item.spent));
});

test('Lost room marker cannot replay a rescue or refill spent dust',()=>{
  const saved=nest(),ix=saved.s.ix;
  saved.floor.cleared.push(ix);
  saved.floor.foes[ix]=[];
  saved.s.flags.dust='1';
  saved.s.combat={round:2,dust:false};
  assert(!saved.floor.looted.includes(ix));
  const game=load(saved.s);
  assert.equal(game.s.combat.dust,false);
  game.s.combat=null;
  assert.equal(game.active(),null);
  assert(game.items.some(item=>item.act==='cutWeb'&&item.spent));
  assert(!game.nearby());
  game.command('use');
  assert(!game.fx.loot);
  assert.equal(game.s.flags.dust,true);
});
