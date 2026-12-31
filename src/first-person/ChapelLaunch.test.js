'use strict';
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
(async()=>{
  for(const coarse of [false,true]){
    let saves=0;
    const h=await boot({coarse,duel:true,localStorage:{
      getItem(){saves++;return null;},setItem(){saves++;}
    }});
    const [foe]=h.game.mobs;
    assert.equal(h.game.mobs.length,1);
    assert.equal(foe.chapelDuel,true);
    assert.equal(h.game.locked,foe);
    const seen=new Set();
    for(let i=0;i<550&&!h.game.s.dead;i++){
      h.frame(20);
      if(foe.wind>0)seen.add(foe.attack);
    }
    assert.equal(seen.size,2);
    assert.equal(saves,0);
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
