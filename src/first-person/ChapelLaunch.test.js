'use strict';
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
(async()=>{
  for(const coarse of [false,true]){
    let saves=0;
    const pending=[];
    const h=await boot({coarse,duel:true,audio:{setTimeout(fn,ms){if(ms===1100)pending.push(fn);}},localStorage:{
      getItem(){saves++;return null;},setItem(){saves++;}
    }});
    const [foe]=h.game.mobs;
    assert.equal(h.game.mobs.length,1);
    assert.equal(foe.chapelDuel,true);
    assert.equal(h.game.locked,foe);
    // An unrelated kill must not announce a practice victory, even if
    // the current roster contains only the marked actor.
    h.game.s.kills=1;
    h.frame(20);
    assert.equal(pending.length,0);
    h.game.s.kills=0;
    const seen=new Set();
    for(let i=0;i<550&&!h.game.s.dead;i++){
      h.frame(20);
      if(foe.wind>0)seen.add(foe.attack);
    }
    assert.equal(seen.size,2);
    assert.equal(saves,0);
    assert.equal(pending.length,0);
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
