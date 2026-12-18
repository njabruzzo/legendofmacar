'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Track selects the named enemy in a crowd, touch='+coarse,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse});
    g.mobs=[];
    g.spawn(0,['orc','goblin'],false);
    const [orc,goblin]=g.mobs;
    for(const [foe,range,angle] of [[orc,5,.34],[goblin,2.5,-.44]]){
      foe.x=g.p.x+range*Math.sin(angle);
      foe.y=g.p.y-range*Math.cos(angle);
      foe.cd=8;
    }
    frame(70);
    assert.equal(g.aim(14,.45,true),goblin);
    assert.match(elements.focus.innerHTML,/<h2>Orc<\/h2>/);
    const track=()=>coarse?listeners.pointerdown({pointerType:'touch',pointerId:8,isPrimary:true,
      target:{closest:()=>({dataset:{cmd:'lock'}})}}):listeners.keydown({key:'z',preventDefault(){}});
    track();
    assert.equal(g.locked?.name,'Orc');
    track();
    assert.equal(g.locked,null);
    g.mobs=[goblin];
    track();
    assert.equal(g.locked,goblin,'wide acquisition remains available without a named target');
  });
}
