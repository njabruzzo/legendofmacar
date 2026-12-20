'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const [attack,stamina,seconds,expected] of [
  ['Slam',23,.5,'Need 24 stamina to block'],
  ['Slam',24,.5,'Guarding'],
  ['Sweep',9,.5,'Need 10 stamina to block'],
  ['Slam',8,.1,'Parry'],
  ['Sweep',9,.1,'Parry']
]){
  test('Held guard vs '+attack+' at '+stamina+' stamina, touch='+coarse,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    g.mobs=[];
    g.spawn(0,['orc'],false);
    Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-1.7,mode:'chase',attack,
      wind:seconds,duration:attack==='Slam'?.91:.58,aim:Math.PI});
    g.s.combat={round:1};
    g.p.stamina=stamina;
    g.guarding=true;
    g.timers.parry=.2;
    frame(75);
    assert.ok(elements.hint.innerHTML.includes(expected),elements.hint.innerHTML);
    assert.equal(g.p.stamina,stamina);
    g.tick=()=>{};
    g.kinCue={caption:'Fendur strikes',until:g.time+1};
    frame(80);
    if(expected==='Guarding')assert.equal(elements.hint.innerHTML,'Fendur strikes');
    else assert.ok(elements.hint.innerHTML.includes(expected),elements.hint.innerHTML);
    g.mobs[0].wind=0;
    g.guarding=false;
    frame(80);
    assert.equal(elements.hint.innerHTML,'Fendur strikes');
  });
}
