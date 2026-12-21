'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const stamina of [15,22]){
  test('Rear bolt interrupts ranged advice within one dodge, touch='+coarse+', stamina='+stamina,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    g.tick=()=>{};
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const [front]=g.mobs;
    Object.assign(front,{x:g.p.x,y:g.p.y-5,mode:'chase'});
    g.s.combat={round:1};
    g.p.stamina=stamina;
    const bolt={x:g.p.x,y:g.p.y+.52+5.5*.27,vx:0,vy:-5.5,life:1,owner:{key:'drow'}};
    g.shots=[bolt];
    frame(80);
    assert.match(elements.hint.innerHTML,/Tap Rune|Rune strike/);
    bolt.y-=.055;
    frame(8);
    assert.equal(elements.hint.innerHTML,stamina===22?'Dodge':'Step clear');
    g.shots=[];
    frame(8);
    assert.match(elements.hint.innerHTML,/Tap Rune|Rune strike/);
  });
}
