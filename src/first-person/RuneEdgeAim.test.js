'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const side of [-1,1]){
  test('Rune edge shows the actual target, touch='+coarse+', side='+side,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    g.tick=()=>{};
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const [orc]=g.mobs;
    g.s.combat={round:1};
    Object.assign(orc,{x:g.p.x,y:g.p.y-5,mode:'chase'});
    g.p.yaw=side*.4;
    g.p.pitch=1;
    frame(80);
    assert.match(elements.hint.innerHTML,/Aim down/);
    g.p.pitch=0;
    frame(80);
    assert.equal(g.runeTarget(),orc);
    assert.equal(g.encounterTarget(),orc);
    assert.equal(elements.reticle.className,'hostile');
    assert.match(elements.hint.innerHTML,coarse?/Tap Rune/:/Rune strike/);
    const focus=g.s.focus;
    g.command('power',0);
    assert.equal(g.s.focus,focus-1);
  });
}
