'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const stamina of [12,23]){
  test('Broken guard at '+stamina+' stamina, touch='+coarse,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const m=g.mobs[0];
    Object.assign(m,{x:g.p.x,y:g.p.y-1.7,attack:'Slam',mode:'chase',cd:5});
    g.s.combat={round:1};
    g.p.stamina=stamina;
    g.timers.regen=1;
    g.guarding=true;
    g.receive(m);
    assert(g.timers.stun>0);
    frame(70);
    const hint=elements.hint.innerHTML;
    assert.match(hint,/Guard broken/);
    assert.equal(/Dodge/.test(hint),g.canDodge);
    assert.doesNotMatch(hint,/Strike|Block/);
    for(let i=0;i<10;i++)frame(70);
    assert.equal(g.timers.stun,0);
    assert.doesNotMatch(elements.hint.innerHTML,/Guard broken/);
  });
}
