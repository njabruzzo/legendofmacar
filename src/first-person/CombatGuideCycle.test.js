'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Cycling a dispersed guide retains living combatants, touch='+coarse,async()=>{
    const {game:g,listeners:l}=await boot({coarse});
    for(const i of [1,2,4])g.s.party[i].up=true;
    g.s.scout=1;
    g.s.combat={round:1};
    g.s.party[1].hp=0;
    g.scoutStep(0);
    assert.equal(g.company.length,2);
    const click=cmd=>l.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    const cycle=()=>{
      if(coarse){click('menu');click('scout');}
      else l.keydown({key:'g',preventDefault(){}});
    };
    cycle();
    assert.equal(g.s.scout,2);
    assert.equal(g.company.length,2);
    cycle();assert.equal(g.s.scout,4);
    cycle();assert.equal(g.s.scout,0);
    assert.equal(g.company.length,0);
    cycle();assert.equal(g.s.scout,2);
    assert.equal(g.company.length,2);
  });
}
