'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [true,false])test('King ward counts down beside range and HP, coarse='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  for(let n=2;n<=10;n++){
    g.floor.lever=true;
    g.command('travel',n);
  }
  g.s.ix=g.world.areas.find(a=>a.boss).ix;
  const king=g.floor.foes[g.s.ix].find(m=>m.key==='king');
  g.alert(g.s.ix);
  Object.assign(g.p,{x:king.x,y:king.y+5,yaw:0});
  function panel(seconds){
    king.runeGuard=seconds;
    frame(65);
    return elements.focus.innerHTML;
  }
  assert.match(panel(1.8),/HP.*½ rune dmg · 1.8s.*AC 20.*5.0 m/);
  assert.match(elements.hint.innerHTML,/Move closer.*maul hit/);
  assert.match(elements.game.className,/giant/);
  assert.match(panel(.08),/½ rune dmg · 0.1s/);
  g.p.y=king.y+2;
  g.p.stamina=1;
  panel(1);
  assert.match(elements.hint.innerHTML,/recover stamina/);
  g.p.stamina=9;
  panel(1);
  assert.match(elements.hint.innerHTML,/Break the ward/);
  g.p.stamina=100;
  g.s.focus=0;
  assert.doesNotMatch(panel(0),/ward|½ rune dmg/);
  assert.match(elements.hint.innerHTML,/restore a rune/);
  g.p.stamina=9;
  king.runeGuard=1;
  g.strike();
  assert.equal(g.pendingStrike?.target,king);
  frame(65);
  assert.match(elements.hint.innerHTML,/Stay in reach/);
});
