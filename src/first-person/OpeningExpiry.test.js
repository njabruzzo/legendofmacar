'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const turn of [false,true]){
  test('Strike opening clears on '+(turn?'lost aim':'recovery')+', touch='+coarse,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    g.mobs=[];
    g.spawn(0,['orc'],false);
    g.alert(0);
    const [orc]=g.mobs;
    Object.assign(orc,{x:g.p.x,y:g.p.y-1.6,recovery:.09,cd:1});
    frame(70);
    for(let i=0;i<5;i++)frame(16);
    assert(orc.recovery>0);
    assert.match(elements.focus.innerHTML,/Opening · Strike/);
    if(turn){orc.recovery=.5;g.face(Math.PI);}
    frame(16);
    if(turn)assert(orc.recovery>0);
    else assert.equal(orc.recovery,0);
    assert.doesNotMatch(elements.focus.innerHTML,/Opening · Strike/);
  });
}
