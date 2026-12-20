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

for(const coarse of [false,true]){
  test('Turning across the guard arc updates the hint on the next frame, touch='+coarse,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    g.mobs=[];
    g.spawn(0,['orc'],false);
    Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-1.7,mode:'chase',attack:'Slam',
      wind:.5,duration:.91,aim:Math.PI});
    g.s.combat={round:1};
    g.p.stamina=23;
    g.guarding=true;
    g.tick=()=>{};
    g.kinCue={caption:'Fendur strikes',until:g.time+1};
    // Both angles share a sector and Dodge advice. Only guardability changes.
    g.p.yaw=1.40;
    frame(75);
    assert.equal(elements.hint.innerHTML,'Fendur strikes');
    g.p.yaw=1.34;
    frame(8);
    assert.equal(elements.hint.innerHTML,'Need 24 stamina to block');
    g.p.yaw=1.40;
    frame(8);
    assert.equal(elements.hint.innerHTML,'Fendur strikes');
  });
}
