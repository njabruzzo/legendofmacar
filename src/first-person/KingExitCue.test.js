'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const coarse of [true,false])test('Cutoff arrow points to the passage and clears on a kill, coarse='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  g.floor.lever=true;
  g.command('travel',2);
  const king=g.goblinKing;
  g.s.ix=king.ix;
  const hall=g.area;
  Object.assign(g.p,{x:hall.x,y:hall.y+3,yaw:0});
  g.alert(king.ix);
  king.hp=1;
  g.rng=()=>.8;
  g.checkKingMorale(king);
  const hint=()=>{frame(70);return elements.hint.innerHTML;};
  assert.match(hint(),/↑ Cut him off/);
  g.face(Math.PI/2);
  assert.match(hint(),/← Cut him off/);
  Object.assign(g.p,{x:king.flee.x,y:king.flee.y+.5});
  assert.match(hint(),/Hold the north passage/);
  king.hp=0;
  g.cleanup();
  assert.doesNotMatch(hint(),/north passage/);
});
