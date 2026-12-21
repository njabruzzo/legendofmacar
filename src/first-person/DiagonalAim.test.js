'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const sneak of [true,false]){
  test('Downhill aim updates during a diagonal reversal, sneak='+sneak,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse:true,audio:{innerWidth:1000,innerHeight:600}});
    g.tick=()=>{};
    g.mobs=[];
    g.spawn(0,['orc'],false);
    g.s.combat={round:1};
    g.sneak=sneak;
    Object.assign(g.p,{x:32,y:53,yaw:-Math.PI+.34,pitch:1});
    Object.assign(g.mobs[0],{mode:'chase',x:32,y:58});
    frame(90);
    assert.match(elements.hint.innerHTML,/Aim down/);
    const send=(type,y,x=750)=>listeners[type]({type,pointerType:'touch',pointerId:1,button:0,
      buttons:1,clientX:x,clientY:y,target:{closest:()=>null}});
    send('pointerdown',250);
    frame(8);
    send('pointermove',270,875);
    frame(8);
    assert.match(elements.hint.innerHTML,/Turn left/);
    send('pointermove',280,750);
    frame(8);
    assert.match(elements.hint.innerHTML,/Aim down/);
  });
}
