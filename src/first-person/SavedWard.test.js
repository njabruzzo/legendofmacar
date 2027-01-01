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
    for(const ward of [3,'3',' 03 '])assert.equal(hit(ward),Math.ceil(full/2));
  });
}
test('Restoring a goblin keeps campaign damage and saved variants',()=>{
  const game=fresh();
  const actor=game.mobs.find(m=>m.key==='goblin');
  const standard=game.monster(actor.key).damage;
  for(const damage of [undefined,null,{toString:null},[],true,'','2d4+1',3]){
    actor.damage=damage;
    const g=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
    const m=g.mobs.find(m=>m.key==='goblin');
    const expected=damage==='2d4+1'||damage===3?damage:standard;
    g.roll=sides=>sides;
    const hp=g.s.party[0].hp;
    assert.equal(g.receive(m),'hit');
    assert.equal(hp-g.s.party[0].hp,g.dice(expected));
    assert.equal(m.damage,expected);
  }
});

test('Signed zero cannot remove the King’s campaign ward',()=>{
  const game=fresh();
  for(let n=2;n<=10;n++){game.floor.lever=true;game.travel(n);}
  const king=game.mobs.find(m=>m.key==='king');
  for(const ward of ['-0',' -0 ',' 0 ']){
    king.ward=ward;
    const restored=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
    assert.equal(restored.mobs.find(m=>m.key==='king').ward,ward===' 0 '?0:1);
  }
});
