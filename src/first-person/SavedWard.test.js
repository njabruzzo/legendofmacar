'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const attacker of [0,2]){
  test('Damaged ward cannot interrupt a restored melee hit, attacker='+attacker,()=>{
    const game=fresh();
    const actor=game.mobs.find(m=>m.key==='goblin');
    function hit(ward){
      actor.ward=ward;
      const g=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
      const m=g.mobs.find(m=>m.key==='goblin');
      g.roll=sides=>sides===20?20:2;
      return g.blow(attacker,m,false);
    }
    const full=hit(0);
    assert.ok(full>0);
    for(const ward of [{toString:null},[3],true])assert.equal(hit(ward),full);
    for(const ward of [3,'3'])assert.equal(hit(ward),Math.ceil(full/2));
  });
}