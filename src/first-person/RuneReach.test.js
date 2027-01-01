'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const range of [14,15]){
  test((coarse?'Touch':'Keyboard')+' rune guidance agrees with casting at '+range+' metres',async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const m=g.mobs[0];
    Object.assign(m,{x:g.p.x,y:g.p.y-range,mode:'chase'});
    g.s.combat={round:1};
    frame();
    assert.equal(g.aim(16,.28),m);
    const focus=g.s.focus;
    g.command('power',0);
    if(range>14){
      assert.equal(g.s.focus,focus);
      assert.match(g.message,/within 14 metres/);
      assert.match(elements.hint.innerHTML,/Move within 14 m/);
      assert.doesNotMatch(elements.hint.innerHTML,/Tap Rune|Q  Rune strike/);
    }else{
      assert.equal(g.s.focus,focus-1);
      assert.match(elements.hint.innerHTML,coarse?/Tap Rune/:/Q  Rune strike/);
    }
  });
}

for(const coarse of [false,true])for(const side of [-1,1]){
  test('An out-of-range orc cannot hide a reachable goblin, touch='+coarse+', side='+side,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    g.tick=()=>{};
    g.mobs=[];
    g.spawn(0,['orc','goblin'],false);
    const [orc,goblin]=g.mobs;
    g.s.combat={round:1};
    Object.assign(orc,{x:g.p.x,y:g.p.y-15,mode:'chase'});
    Object.assign(goblin,{x:g.p.x+5*Math.sin(.4*side),y:g.p.y-5*Math.cos(.4),mode:'chase'});
    frame(80);
    assert.equal(g.aim(16,.28),orc);
    assert.equal(g.runeTarget(),goblin);
    assert.match(elements.focus.innerHTML,/<h2>Goblin<\/h2>/);
    assert.match(elements.focus.innerHTML,/data-cmd="lock"/);
    assert.match(elements.hint.innerHTML,coarse?/Tap Rune/:/Q  Rune strike/);
    const focus=g.s.focus;
    g.command('power',0);
    assert.equal(g.s.focus,focus-1);
  });
}

test('A walking orc beyond cast range does not force repeated crowd scans',async()=>{
  const {game:g,frame,elements}=await boot();
  g.tick=()=>{};
  g.mobs=[];
  g.spawn(0,['orc','goblin'],false);
  g.s.combat={round:1};
  const [orc,goblin]=g.mobs;
  Object.assign(orc,{x:g.p.x,y:g.p.y-15,mode:'chase',walking:true});
  Object.assign(goblin,{x:g.p.x+5*Math.sin(.37),y:g.p.y-5*Math.cos(.37),mode:'chase'});
  frame(80);
  assert.match(elements.focus.innerHTML,/<h2>Goblin<\/h2>/);
  const select=g.encounterTarget.bind(g);
  let scans=0;
  g.encounterTarget=(...args)=>{scans++;return select(...args);};
  for(let i=0;i<5;i++){orc.y+=.01;frame(8);}
  assert.equal(scans,0);
  orc.y=g.p.y-14;
  frame(8);
  assert.match(elements.focus.innerHTML,/<h2>Orc<\/h2>/);
});
