'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {timing}=require('./Maul');

for(const action of ['miss','hit','rune','last HP','shattered']){
  test('The crown thrall reports its own damage after '+action,()=>{
    const g=fresh();
    g.mobs=[];g.spawn(0,['orc'],false);
    const m=g.mobs[0];
    Object.assign(m,{x:g.p.x,y:g.p.y-1.8,hp:action==='last HP'?1:100,max:100});
    g.alert(0);
    g.s.flags.crownChoice=action==='shattered'?'break':'wear';
    g.roll=()=>action==='hit'?20:1;
    g.dice=()=>4;
    if(action==='rune')g.strike(0);
    else {g.strike();g.meleeStep(timing.contact);}
    const notes=g.s.log.filter(line=>line.includes('Crown thrall'));
    if(action==='shattered'){
      assert.equal(m.hp,100);
      assert.equal(notes.length,0);
      return;
    }
    assert.equal(notes.length,1);
    if(action==='last HP')assert.match(notes[0],/1 damage/);
    else {
      assert.match(g.message,/Crown thrall · 2 damage/);
      if(action==='miss'){assert.match(g.message,/Miss/);assert.equal(m.hp,98);}
    }
  });
}
