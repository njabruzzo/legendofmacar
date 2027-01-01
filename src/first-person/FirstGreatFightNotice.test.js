'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Skeleton deflection advice ends with its own guard, touch='+coarse,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    g.mobs=[];
    g.spawn(0,['fangedSkeleton'],false);
    const [foe]=g.mobs;
    g.alert(0);
    Object.assign(foe,{x:g.p.x,y:g.p.y-1.8,yaw:Math.PI,cd:100,hp:40,max:40,skeletonGuard:true});
    g.world.clear=()=>true;
    g.s.scout=0;
    g.rng=()=>.6;
    frame(50);
    g.strike();
    assert.equal(g.pendingStrike?.target,foe);
    for(let i=0;i<4;i++)frame(60);
    const advice=()=>elements.notice.innerHTML.includes('Wait for its sweep');
    assert.equal(foe.hp,40,'The guarded hit is deflected');
    assert(advice(),'Guard instruction appears');
    assert.equal(foe.skeletonGuard,true);
    frame(16);
    assert(advice(),'Instruction persists while the guard remains');
    // A committed sweep misses Macar without replacing the notice with HP loss.
    Object.assign(foe,{wind:.01,duration:.58,attack:'Sweep',aim:0});
    frame(20);
    assert.notEqual(foe.skeletonGuard,true);
    assert.equal(foe.outcome,'miss');
    assert(!advice(),'Do not tell the player to wait for an already completed sweep');
    assert.match(elements.notice.innerHTML,/Skeleton deflected the blow/);
  });
}
