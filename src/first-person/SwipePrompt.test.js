'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const pointerType of ['touch','mouse','pen'])for(const end of ['release','move then release','cancel',...(pointerType==='touch'?[]:['chord'])]){
  test('West Rats shows the correct action on the first frame after '+pointerType+' '+end,async()=>{
    const touch=pointerType==='touch';
    const {game:g,frame,elements,listeners}=await boot({coarse:touch,audio:{innerWidth:touch?390:1000,innerHeight:844}});
    if(!touch)listeners.pointerlockerror({});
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
    const send=(type,clientX,extra={})=>listeners[type]({
      type,clientX,clientY:320,pointerType,isPrimary:true,pointerId:1,
      button:0,buttons:type==='pointerdown'||type==='pointermove'?1:0,target:{closest:()=>null},...extra
    });
    send('pointerdown',touch?335:731);
    if(end==='move then release')send('pointermove',65);
    if(end==='chord'){
      send('pointermove',731,{button:2,buttons:3});
      send('pointermove',65,{button:0,buttons:2});
    }else send(end==='cancel'?'pointercancel':'pointerup',65);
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
