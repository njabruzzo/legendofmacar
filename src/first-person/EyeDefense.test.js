'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const open of [false,true]){
  test('Defend before attacking the Eye, open='+open+', touch='+coarse,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    for(let n=2;n<=8;n++){g.floor.lever=true;g.command('travel',n);}
    const eye=g.tyrant;
    g.s.ix=eye.ix;
    g.mobs=[eye];
    Object.assign(g.p,{x:eye.x,y:eye.y+2,yaw:0});
    g.alert(eye.ix);
    g.tick=()=>{};
    g.setGaze(eye,open);
    const hint=()=>{frame(8);return elements.hint.innerHTML;};
    frame(80);
    assert.equal(g.suppressed,open);
    Object.assign(eye,{attack:'Bite',wind:.15,duration:.58,aim:Math.PI});
    assert.match(hint(),open?/Magic blocked · Block/:/Eye shut · Block/);
    g.timers.stun=.2;
    assert.match(hint(),/Guard broken · Dodge/);
    g.timers.stun=0;
    eye.wind=0;
    assert.match(hint(),open?/Strike or flank/:/Cast now/);
  });
}

for(const coarse of [false,true]){
  test('An imminent Eye ray interrupts casting advice until deflected, touch='+coarse,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse});
    g.rng=()=>.5;
    for(let n=2;n<=8;n++){g.floor.lever=true;g.command('travel',n);}
    const eye=g.tyrant;
    g.s.ix=eye.ix;
    Object.assign(g.p,{x:eye.x,y:eye.y+5,yaw:0});
    g.s.focus=2;
    g.alert(eye.ix);
    const until=ready=>{
      for(let i=0;i<260;i++){
        frame(16);
        if(ready(g.incoming()))return;
      }
      assert.fail('Eye ray did not reach the expected phase');
    };
    until(t=>t?.source===eye&&t.spell&&!t.withinDodge);
    assert.match(elements.hint.innerHTML,/Eye shut · Cast now/);
    until(t=>t?.source===eye&&t.spell&&t.withinDodge);
    assert.match(elements.hint.innerHTML,/Eye shut · Block or dodge/);
    assert.doesNotMatch(elements.hint.innerHTML,/Cast now/);
    until(t=>t?.source===eye&&t.seconds<.1);
    const touch={pointerType:'touch',pointerId:1,button:0,isPrimary:true,target:{closest:()=>({dataset:{cmd:'guard'}})}};
    if(coarse)listeners.pointerdown(touch);
    else listeners.keydown({key:'2',code:'Digit2',preventDefault(){}});
    until(()=>g.s.focus===3);
    if(coarse)listeners.pointerup({...touch,type:'pointerup'});
    else listeners.keyup({key:'2',code:'Digit2'});
    assert.equal(g.shots.length,0);
    assert.match(elements.hint.innerHTML,/Eye shut · Cast now/);
  });
}
