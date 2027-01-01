'use strict';
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
(async()=>{
  for(const coarse of [false,true])for(const expected of [['Sweep','Sweep','Slam'],['Slam','Slam','Sweep']]){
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
    assert.ok(h.elements.actions.innerHTML.includes('When still, sidestep right in the Chapel duel; otherwise step backward.'));
    assert.equal(pending.length,0);
    h.game.s.kills=0;
    // Exercise HUD rendering with controlled aim and a simultaneous warning.
    let target=foe,ready=true;
    const other={chapelDuel:false};
    let warning={source:other,sector:0,progress:.5,attack:'Sweep',guardable:true};
    const own=Object.getOwnPropertyDescriptor(h.game,'maulTarget');
    const incoming=h.game.incoming,canRiposte=h.game.canRiposte,defenseHint=h.game.defenseHint;
    Object.defineProperty(h.game,'maulTarget',{configurable:true,get:()=>target});
    h.game.incoming=()=>warning;
    h.game.canRiposte=m=>ready&&m===foe;
    h.game.defenseHint=()=> 'Block';
    const markup=()=>{h.frame(60);return h.elements.focus.innerHTML;};
    const both=markup();
    assert.ok(both.includes('Sweep · Block'));
    assert.ok(both.indexOf('Sweep · Block')<both.indexOf('Chapel opponent · Guard open · Counter'));
    ready=false;
    assert.ok(!markup().includes('Chapel opponent · Guard open · Counter'));
    ready=true;warning={...warning,source:foe};
    assert.ok(!markup().includes('Chapel opponent · Guard open · Counter'));
    warning={...warning,source:other};target=null;
    assert.ok(!markup().includes('Chapel opponent · Guard open · Counter'));
    if(own)Object.defineProperty(h.game,'maulTarget',own);
    else delete h.game.maulTarget;
    Object.assign(h.game,{incoming,canRiposte,defenseHint});
    // Control encounter RNG only in this test. Independent attack draws can
    // legally repeat; exercise both openers and a repeat before the opposite cue.
    const seen=[];
    h.game.rng=()=>expected[Math.min(seen.length,expected.length-1)]==='Sweep'?.1:.9;
    let wasWinding=false;
    for(let i=0;i<550&&!h.game.s.dead&&seen.length<expected.length;i++){
      h.frame(20);
      const winding=foe.wind>0;
      if(winding&&!wasWinding)seen.push(foe.attack);
      wasWinding=winding;
    }
    assert.deepEqual(seen,expected,`Committed cues (coarse=${coarse})`);
    assert.equal(saves,0);
    assert.equal(pending.length,0);
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
