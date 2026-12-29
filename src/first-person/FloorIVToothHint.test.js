'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Game}=require('./Adventure');
const {fresh}=require('./Underworld.test');
const objective=Game.prototype.objective;
const clue=' · Tooth in Hall of Names';
for(const n of [3,4,5])for(const guard of [false,true])for(const lever of [false,true])for(const stair of [false,true])for(const unclaimedTooth of [false,true]){
  const g={s:{n},floor:{guard,lever},stair,unclaimedTooth,riteLift:null};
  const result=objective.call(g);
  const exitReady=guard||lever||stair;
  assert.equal(result[1].includes(clue),n===4&&unclaimedTooth&&exitReady);
  if(guard&&!lever&&stair)assert.equal(result[1].replace(clue,''),'Throw the lift lever or take the stairs to floor '+(n+1));
  else if(lever||stair)assert.equal(result[1].replace(clue,''),'Descend to floor '+(n+1));
  else if(guard)assert.equal(result[1].replace(clue,''),'Throw the lift lever');
}
const g=fresh(482);
for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
const tooth=g.items.find(i=>i.act==='tooth');
assert.equal(g.rooms[tooth.ix].id,'hall-of-names');
g.floor.guard=true;g.refresh();
assert.equal(g.guide.goal.act,'lever','guard must be cleared before lift lever');
g.floor.lever=true;g.refresh();
assert(g.objective()[1].includes(clue));
assert.equal(g.guide.goal.act,'lift','optional clue does not redirect compass');
g.s.found.push(g.data.quest.id);g.refresh();
assert(!g.objective()[1].includes(clue));
g.s.found.pop();g.s.altar.push(g.data.quest.id);g.refresh();
assert(!g.objective()[1].includes(clue));
console.log('Floor IV tooth hint preserves exit choice, guide and ownership.');
