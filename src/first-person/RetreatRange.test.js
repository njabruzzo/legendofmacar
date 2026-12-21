'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [true,false])for(const locked of [true,false]){
  test('Retreat updates Rune advice and target handoff, touch='+coarse+', locked='+locked,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    g.tick=()=>{};
    g.mobs=[];
    g.spawn(0,['orc','goblin'],false);
    const [orc,goblin]=g.mobs;
    g.s.combat={round:1};
    Object.assign(g.p,{x:32,y:65,yaw:0});
    Object.assign(orc,{x:32,y:60,mode:'chase'});
    Object.assign(goblin,{x:35,y:60,mode:'chase'});
    if(locked)g.toggleLock();
    frame(90);
    for(const d of [13.95,14.05,13.95,15.99,16.01]){
      orc.y=g.p.y-d;
      if(d>16)goblin.x=g.p.x;
      g.track(.008);
      frame(8);
      const outside=d>14&&d<=16;
      assert.equal(g.locked===orc,locked&&d<=16);
      assert.equal(g.runeTarget(),outside?null:d>16?goblin:orc);
      assert.equal(elements.hint.innerHTML.includes('Move within 14 m'),outside);
      assert.ok(elements.focus.innerHTML.includes(d>16?goblin.name:orc.name));
    }
  });
}

for(const coarse of [true,false])test('A pursuer enters sight before entering Rune range, touch='+coarse,async()=>{
  const {game:g,frame,elements}=await boot({coarse});
  g.tick=()=>{};
  g.mobs=[];
  g.spawn(0,['orc'],false);
  const [orc]=g.mobs;
  g.s.combat={round:1};
  Object.assign(g.p,{x:32,y:65,yaw:0});
  Object.assign(orc,{x:32,y:48.99,mode:'chase'});
  frame(90);
  assert.equal(elements.reticle.className,'');
  orc.y=49.01;
  frame(8);
  assert.equal(elements.reticle.className,'hostile');
  assert.match(elements.hint.innerHTML,/Move within 14 m/);
  orc.y=51.01;
  frame(8);
  assert.equal(g.runeTarget(),orc);
  assert.match(elements.hint.innerHTML,coarse?/Tap Rune/:/Rune strike/);
});
