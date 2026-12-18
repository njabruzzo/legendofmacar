'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const {timing}=require('./Maul');
const book=require('../campaign/maps/campaign-levels.json');

for(const rune of [false,true])for(const [round,after] of [[{toString:null},1],[undefined,1],['7',8],[3,4]]){
  test('Restored '+(rune?'rune':'maul')+' contact advances round '+JSON.stringify(round),()=>{
    const original=fresh();
    original.spawn(0,['orc'],false);
    const {s,p}=original;
    Object.assign(original.floor.foes[0][0],{x:p.x,y:p.y-1.7,mode:'chase',hp:100,max:100});
    s.party[3].up=true;
    s.combat={round,orboSeconds:.3};
    const g=new Expedition(book,JSON.parse(JSON.stringify(s)),()=>.5);
    if(!Number.isInteger(round))assert.equal(g.timers.shield,0);
    if(rune)g.strike(0);
    else {g.strike();g.meleeStep(timing.contact);}
    assert.equal(g.s.combat.round,after);
  });
}
