'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);

for(const [damage,expected,rolls] of [[' 2d4+1 ',9,2],['\t2D8-1\n',15,2],[' 4 ',4,0],[' 101d6 ',1,0],[' 1d0 ',1,0]]){
  test('Restored damage '+JSON.stringify(damage)+' uses the intended rolls',()=>{
    const game=fresh();
    game.mobs.find(m=>m.key==='goblin').damage=damage;
    const g=reload(game);
    const foe=g.mobs.find(m=>m.key==='goblin');
    let count=0;
    g.roll=sides=>{
      if(sides!==20)count++;
      return sides;
    };
    const hp=g.s.party[0].hp;
    assert.equal(g.receive(foe),'hit');
    assert.equal(hp-g.s.party[0].hp,expected);
    assert.equal(count,rolls);
  });
}
