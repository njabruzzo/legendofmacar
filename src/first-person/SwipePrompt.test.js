'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const end of ['release','move then release','cancel']){
  test('West Rats shows the correct action on the first frame after touch '+end,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse:true,audio:{innerWidth:390,innerHeight:844}});
    g.floor.lever=true;
    g.travel(2);
    g.s.ix=g.rooms.findIndex(room=>room.id==='west-rats');
    g.alert(g.s.ix);
    for(const foe of g.floor.foes[g.s.ix])foe.hp=0;
    g.cleanup();
    const crystal=g.area.crystals[1],x=2.1,y=65.82;
    Object.assign(g.p,{x,y,pitch:-.35,yaw:Math.atan2(crystal.x-x,y-crystal.y)});
    frame(100);
    assert.match(elements.prompt.innerHTML,/Sound the stone/);
    const send=(type,clientX)=>listeners[type]({
      type,clientX,clientY:320,pointerType:'touch',isPrimary:true,pointerId:1,
      button:0,buttons:type==='pointerdown'||type==='pointermove'?1:0,target:{closest:()=>null}
    });
    send('pointerdown',335);
    if(end==='move then release')send('pointermove',65);
    send(end==='cancel'?'pointercancel':'pointerup',65);
    frame(16); // Before the periodic HUD refresh.
    assert(!g.floor.dig&&!elements.modal.open);
    if(end==='cancel'){
      assert.equal(g.nearby()?.act,'stone');
      assert.match(elements.prompt.innerHTML,/Sound the stone/);
      return;
    }
    assert.equal(g.nearby()?.act,'dig');
    assert.match(elements.prompt.innerHTML,/Dig loose earth/);
    listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
    assert.equal(g.floor.dig,1);
    assert.match(elements.prompt.innerHTML,/Clear rubble/);
  });
}
