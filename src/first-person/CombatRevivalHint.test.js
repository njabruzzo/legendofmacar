'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Dispersed portrait updates recovery advice on combat boundaries, touch='+coarse,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    Object.assign(g.s.party[2],{up:true,hp:0});
    // Hold the encounter steady while the HUD refreshes.
    g.tick=()=>{};
    const check=hint=>{
      frame(80);
      assert.ok(elements.party.innerHTML.includes('Fendur · Dispersed · '+hint),hint);
    };
    check('Rest to revive');
    g.s.combat={round:1};
    check('Leave combat and make camp');
    g.s.party[4].up=true;
    g.s.focus=0;
    check('Recover a rune for Stone prayer');
    g.s.focus=1;
    check('Cast Stone prayer');
    g.s.combat=null;
    check('Stone prayer or rest to revive');
    g.s.focus=0;
    check('Rest or recover a rune for Stone prayer');
    g.s.focus=1;
    g.timers.swing=.25;
    check('Rest or finish your attack before Stone prayer');
    g.timers.swing=0;
    g.timers.evade=.1;
    check('Rest or finish dodging before Stone prayer');
    g.timers.evade=0;
    check('Stone prayer or rest to revive');
  });
}
