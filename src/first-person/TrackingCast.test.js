'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const side of [-1,1]){
  test('Wait for Rune alignment after locking at the edge, touch='+coarse+', side='+side,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    g.tick=()=>{};
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const [foe]=g.mobs;
    g.world.clear=()=>true;
    g.s.combat={round:1};
    g.p.yaw=g.p.pitch=0;
    Object.assign(foe,{mode:'chase',x:g.p.x+side*2.3,y:g.p.y-4.5});
    g.toggleLock();
    assert.equal(g.locked,foe);
    assert.equal(g.aim(g.runeReach),null);
    frame(90);
    assert.match(elements.hint.innerHTML,/Tracking.*Wait to cast/);
    for(let i=0;i<10;i++)g.track(.02);
    frame(90);
    assert.equal(g.aim(g.runeReach),foe);
    assert.match(elements.hint.innerHTML,coarse?/Tap Rune/:/Rune strike/);
    const before=g.s.focus;
    g.command('power',0);
    assert.equal(g.s.focus,before-1);
  });
}

for(const coarse of [false,true])for(const side of [-1,1]){
  test('Free aim at the close acquisition edge, touch='+coarse+', side='+side,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    g.tick=()=>{};
    g.mobs=[];
    g.spawn(0,['orc'],false);
    g.s.combat={round:1};
    const [foe]=g.mobs;
    for(const d of [2.9,3]){
      Object.assign(foe,{mode:'chase',x:g.p.x,y:g.p.y-d});
      g.p.pitch=0;
      g.p.yaw=-side*(.355+Math.atan2(.36,d));
      assert.equal(g.encounterTarget(),foe);
      assert.equal(g.aim(g.runeReach),null);
      frame(90);
      assert.match(elements.hint.innerHTML,side<0?/Turn left/:/Turn right/);
      g.p.yaw+=side*.01;
      frame(8);
      assert.match(elements.hint.innerHTML,coarse?/Tap Rune/:/Rune strike/);
      g.p.yaw-=side*.01;
      frame(8);
      assert.match(elements.hint.innerHTML,side<0?/Turn left/:/Turn right/);
      const focus=g.s.focus;
      g.command('power',0);
      assert.equal(g.s.focus,focus);
      assert.match(g.message,/Aim at an enemy/);
      g.p.yaw+=side*.01;
      frame(90);
      assert.equal(g.aim(g.runeReach),foe);
      assert.match(elements.hint.innerHTML,coarse?/Tap Rune/:/Rune strike/);
    }
    const before=g.s.focus;
    g.command('power',0);
    assert.equal(g.s.focus,before-1);
  });
}
