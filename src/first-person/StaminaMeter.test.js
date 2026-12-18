'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Stamina never advertises a strike or dodge too early, touch='+coarse,async()=>{
  const {game:g,frame,elements,listeners}=await boot({coarse});
  g.tick=()=>{};
  for(const amount of [8.99,9,21.99,22,100]){
    g.p.stamina=amount;
    frame(80);
    assert.equal(elements.energy.style.width,Math.floor(amount)+'%');
    assert.equal(elements.energy.ariaValueNow,String(Math.floor(amount)));
  }
  assert.match(elements.party.innerHTML,/role="meter" aria-label="Stamina"/);
  listeners.keydown({key:'h',preventDefault(){}});
  assert.match(elements.modal.innerHTML,/9 for Strike and 22 for Dodge/);
});
for(const hz of [30,50,60,90,100,120,144,200,240,300]){
  test('One second of recovery makes Dodge affordable at '+hz+' Hz',async()=>{
    const {game:g,frame,elements}=await boot();
    g.mobs=[];
    g.p.stamina=2;
    g.s.talents.vigor=0;
    for(let i=1;i<hz;i++)g.tick(1/hz);
    assert(!g.canDodge);
    g.tick(1/hz);
    frame(80);
    assert.equal(elements.energy.ariaValueNow,'22');
    assert(g.canDodge);
    g.dodge(1,0);
    assert.equal(g.p.stamina,0);
    assert(g.timers.evade>0);
  });
}

for(const threshold of [9,22]){
  test('Stamina meter crosses '+threshold+' with the movement frame in both directions',async()=>{
    const {game:g,frame,elements,listeners}=await boot();
    g.mobs=[];
    g.p.stamina=threshold-.1;
    frame(80);
    assert.equal(elements.energy.ariaValueNow,String(threshold-1));
    frame(10);
    assert(g.p.stamina>=threshold);
    assert.equal(elements.energy.ariaValueNow,String(threshold));
    listeners.keydown({key:'w',code:'KeyW',preventDefault(){}});
    listeners.keydown({key:'Shift',code:'ShiftLeft',preventDefault(){}});
    frame(10);
    assert(g.p.stamina<threshold);
    assert.equal(elements.energy.style.width,(threshold-1)+'%');
    assert.equal(elements.energy.ariaValueNow,String(threshold-1));
  });
}
