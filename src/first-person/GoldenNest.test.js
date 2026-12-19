'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,offset}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const load=state=>new Expedition(book,JSON.parse(JSON.stringify(state)),()=>.6);

const game=load(null);
for(let n=2;n<=4;n++){game.floor.lever=true;game.travel(n);}
const eggs=game.items.find(a=>a.act==='eggs');
game.s.ix=eggs.ix;
Object.assign(game.p,offset(eggs,2,0,-2));
game.p.yaw=bearing(game.p,eggs);
const gold=game.s.bag.gp;
assert.equal(game.nearby()?.act,'eggs');
game.command('use');
assert.equal(game.s.bag.gp,gold);
assert.equal(game.nearby()?.act,'eggs');
game.floor.cleared.push(eggs.ix);
game.floor.foes[eggs.ix]=[];
const cleared=load(game.s);
cleared.command('use');
assert.equal(cleared.s.bag.gp,gold+90);
for(const g of [cleared,load(cleared.s)]){
  const nest=g.items.find(a=>a.act==='emptyNest');
  assert(nest.spent&&!nest.art);
  for(const k of ['ix','x','y','z'])assert.equal(nest[k],eggs[k]);
  assert(!g.items.some(a=>a.act==='eggs'));
  assert.notEqual(g.nearby()?.act,'emptyNest');
  g.command('use');
  assert.equal(g.s.bag.gp,gold+90);
  assert.equal(g.floor.looted.filter(ix=>ix===eggs.ix).length,1);
}
