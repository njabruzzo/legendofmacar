'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');

for(const coarse of [true,false]){
  test('Fire Giant framing keeps the warning and tracking control on '+(coarse?'touch':'desktop'),async()=>{
    const {game:g,frame,elements,listeners}=await bootPlay({coarse});
    const focus=elements.focus;
    g.mobs=[];g.spawn(0,['firegiant'],false);
    const foe=g.mobs[0];
    Object.assign(foe,{x:g.p.x,y:g.p.y-1.8,name:'Fire giant',yaw:Math.PI,mode:'chase',cd:0});
    g.s.combat={round:0};
    frame(70);frame(70);
    assert.match(elements.game.className,/\bgiant\b/);
    assert.match(focus.innerHTML,/Fire giant/);
    assert.match(focus.innerHTML,/Ahead · Slam · Parry or dodge/);
    assert.match(focus.innerHTML,/data-cmd="lock" aria-pressed="false"/);
    assert.match(focus.innerHTML,coarse?/Tap · Track/:/Z · Track/);
    listeners.keydown({key:'z',preventDefault(){}});
    assert.equal(g.locked,foe);
    assert.match(focus.innerHTML,/aria-pressed="true"/);
    assert.match(focus.innerHTML,/Release/);
    g.locked=null;
    g.face(Math.PI);
    frame(70);
    assert.doesNotMatch(elements.game.className,/\bgiant\b/);
    assert.match(focus.innerHTML,/Behind · Slam/);
  });
}
