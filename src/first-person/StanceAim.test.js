'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const d of [1.4,2]){
  test('Sneak changes maul aim at '+d+' m without turning, touch='+coarse,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse,audio:{innerWidth:844,innerHeight:390}});
    g.mobs=[];
    g.spawn(0,['rat'],false);
    const rat=g.mobs[0];
    Object.assign(rat,{x:g.p.x,y:g.p.y-d,mode:'chase',cd:8,stagger:2});
    g.s.combat={round:1};
    frame(90);
    assert.equal(g.maulTarget,null);
    assert.match(elements.hint.innerHTML,/Aim down/);
    const touch=(type,pointerId,timeStamp)=>listeners[type]({type,pointerId,timeStamp,
      pointerType:'touch',button:0,clientX:120,clientY:280,target:{closest:()=>null}});
    const key=type=>listeners[type]({key:'c',code:'KeyC',preventDefault(){}});
    if(coarse){
      touch('pointerdown',1,100);
      touch('pointerup',1,130);
      touch('pointerdown',2,180);
    }else key('keydown');
    frame(8);
    assert.equal(g.sneak,true);
    assert.equal(g.maulTarget,rat);
    assert.equal(elements.reticle.className,'inrange');
    assert.doesNotMatch(elements.hint.innerHTML,/Aim down/);
    if(coarse)touch('pointerup',2,190);
    else key('keyup');
    frame(8);
    assert.equal(g.sneak,false);
    assert.equal(g.maulTarget,null);
    assert.equal(elements.reticle.className,'hostile');
    assert.match(elements.hint.innerHTML,/Aim down/);
  });
}
