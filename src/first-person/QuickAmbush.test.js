'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const release of [false,true]){
  test('Maul samples sneak changes before the next frame, touch='+coarse+', release='+release,async()=>{
    const {game:g,listeners:l,frame}=await boot({coarse,audio:{innerWidth:844,innerHeight:390}});
    frame();
    const key=(type,key)=>l[type]({key,preventDefault(){}});
    const touch=(type,id,timeStamp,cmd)=>l[type]({
      type,pointerType:'touch',pointerId:id,isPrimary:id!==3,timeStamp,
      button:0,clientX:120,clientY:280,target:{closest:()=>cmd?{dataset:{cmd}}:null}
    });
    if(coarse){
      touch('pointerdown',1,0);touch('pointerup',1,50);
      touch('pointerdown',2,150);
    }else key('keydown','c');
    if(release){
      frame(60);
      assert(g.sneak);
      if(coarse)touch('pointerup',2,220);
      else key('keyup','c');
    }
    g.mobs=[];
    g.spawn(0,['goblin'],false);
    Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-2.4});
    const time=g.time;
    if(coarse)touch('pointerdown',3,225,'attack');
    else key('keydown','1');
    assert.equal(g.time,time);
    assert.equal(g.pendingStrike.target,g.mobs[0]);
    assert.equal(g.pendingStrike.surprise,!release);
  });
}
