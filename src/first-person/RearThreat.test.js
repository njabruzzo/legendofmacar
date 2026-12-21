'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const focus of [0,2]){
  test('A rear swing interrupts rune advice, touch='+coarse+', focus='+focus,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    g.tick=()=>{};
    g.mobs=[];
    g.spawn(0,['orc','orc'],false);
    const [front,rear]=g.mobs;
    g.s.combat={round:1};
    g.s.focus=focus;
    Object.assign(front,{x:g.p.x,y:g.p.y-5,mode:'chase'});
    Object.assign(rear,{x:g.p.x,y:g.p.y+1.5,mode:'chase',attack:'Sweep',wind:.15,duration:.58,aim:0});
    const hint=()=>{frame(80);return elements.hint.innerHTML;};
    assert.equal(g.runeTarget(),front);
    assert.equal(hint(),'Dodge');
    g.p.stamina=15;
    assert.equal(hint(),'Step clear');
    rear.wind=0;
    assert.match(hint(),focus?/Tap Rune|Rune strike/:/restore a rune/);
  });
}
