'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [true,false])for(const side of [-1,1]){
  test('Rune guidance follows cover at a pillar edge, touch='+coarse+', side='+side,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const [orc]=g.mobs;
    const {x,y}=g.area.posts[1];
    Object.assign(orc,{x:x-1.5,y:y+side*.58,mode:'chase',cd:2});
    Object.assign(g.p,{x:x+2,y:orc.y,yaw:-Math.PI/2});
    g.alert(0);
    g.tick=dt=>g.enemyStep(orc,dt);
    frame(90);
    frame(60);
    assert.equal(g.runeTarget(),orc);
    assert.equal(elements.reticle.className,'hostile');
    g.p.y=y+side*.50;
    frame(8);
    assert.equal(g.runeTarget(),null);
    assert.equal(elements.reticle.className,'');
    assert.doesNotMatch(elements.hint.innerHTML,/Tap Rune|Rune strike/);
    g.p.y=y+side*.58;
    frame(8);
    assert.equal(g.runeTarget(),orc);
    assert.equal(elements.reticle.className,'hostile');
    assert.match(elements.hint.innerHTML,coarse?/Tap Rune/:/Rune strike/);
  });
}
