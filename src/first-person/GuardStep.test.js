'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const side of [-1,1]){
  test('Low stamina points around the escort, side='+side+', touch='+coarse,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    g.floor.lever=true;
    g.command('travel',2);
    const king=g.goblinKing;
    g.s.ix=king.ix;
    Object.assign(g.p,{x:42.72,y:16+side*.36,yaw:side*Math.PI/18,stamina:5});
    g.alert(king.ix);
    king.hp=1;
    g.rng=()=>.8;
    g.checkKingMorale(king);
    const guard=g.floor.foes[king.ix].find(m=>m.key==='goblinBoss');
    Object.assign(guard,{x:43.19,y:16+side*.82,cd:1,recovery:.5});
    frame(16);
    assert.ok(elements.hint.innerHTML.includes((side<0?'↘':'↗')+' Sidestep the guard'));
  });
}
