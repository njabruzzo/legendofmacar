'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const released of [false,true]){
  test('West Rats updates the crystal prompt as movement crosses reach, released='+released,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse:true,audio:{innerWidth:390,innerHeight:844}});
    g.floor.lever=true;
    g.travel(2);
    g.s.ix=g.rooms.findIndex(room=>room.id==='west-rats');
    g.alert(g.s.ix);
    for(const foe of g.floor.foes[g.s.ix])foe.hp=0;
    g.cleanup();
    const crystal=g.area.crystals[1],x=1.9,y=65.73;
    Object.assign(g.p,{x,y,pitch:-.35,yaw:Math.atan2(crystal.x-x,y-crystal.y)});
    frame(100);
    assert.match(elements.prompt.innerHTML,/Sound the stone/);

    const send=(type,clientY,timeStamp)=>listeners[type]({
      type,clientX:65,clientY,timeStamp,pointerType:'touch',pointerId:1,isPrimary:true,
      button:0,buttons:type==='pointerup'?0:1,target:{closest:()=>null}
    });
    send('pointerdown',580,201);
    send('pointermove',630,204);
    if(released)send('pointerup',630,225);
    frame(32); // Back out of crystal reach before the periodic HUD refresh.
    assert.equal(g.nearby(),null);
    assert(!g.floor.dig&&!elements.modal.open);
    assert.doesNotMatch(elements.prompt.innerHTML,/Sound the stone|Dig loose earth/);
    g.p.pitch=0;
    frame(100);
    assert.equal(g.nearby()?.act,'dig');
    assert.match(elements.prompt.innerHTML,/Dig loose earth/);
  });
}
