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

const boot=require('./PlayHarness');
for(const hp of [1,100]){
  test('Miss with a crown assist shows the damage once in the HUD, HP='+hp,async()=>{
    const {game:g,listeners,frame,elements}=await boot();
    g.mobs=[];g.spawn(0,['orc'],false);
    Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-1.8,hp,max:100,cd:10});
    g.alert(0);
    g.s.flags.crownChoice='wear';
    g.roll=()=>1;
    frame();
    listeners.keydown({key:'1',preventDefault(){}});
    listeners.keyup({key:'1'});
    for(let n=0;n<14;n++)frame(20);
    const notice=elements.notice.innerHTML;
    assert.match(notice,hp===1?/cleared.*XP/:/Miss/);
    assert.equal(notice.split('Crown thrall').length,2);
    assert.ok(notice.includes('Crown thrall · '+Math.min(2,hp)+' damage'));
  });
}
