'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function attackTable(ac){
  const game=fresh();
  const actor=game.mobs.find(m=>m.key==='goblin');
  actor.ac=ac;
  const g=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
  const foe=g.mobs.find(m=>m.key==='goblin');
  return Array.from({length:20},(_,i)=>{
    g.roll=sides=>sides===20?i+1:1;
    return g.blow(0,foe,false);
  });
}

test('Repair missing armor so ordinary hits can land again',()=>{
  const baseline=attackTable(fresh().monster('goblin').ac);
  assert(baseline.slice(1,-1).some(Boolean));
  for(const ac of [undefined,null,'broken',{toString:null}])assert.deepEqual(attackTable(ac),baseline);
});

test('Preserve weakened armor and numeric legacy variants',()=>{
  for(const ac of ['7',' 007 ',' -1 '])assert.deepEqual(attackTable(ac),attackTable(Number(ac)));
  assert.notDeepEqual(attackTable(7),attackTable(19));
  assert.equal(attackTable(0)[0],0);
});
