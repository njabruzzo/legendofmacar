'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const rations of [0,1]){
  test((coarse?'Touch':'Keyboard')+' warns about poison after retreat with '+rations+' rations',async()=>{
    const {game:g,elements,listeners,frame}=await boot({coarse});
    const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    g.s.bag.rations=rations;
    g.s.party[0].hp=2;
    g.timers.poison=1.5;
    g.s.combat={round:1};
    g.mobs=[];
    g.cleanup();
    assert.equal(g.s.combat,null);
    g.kinCue={caption:'Earlier battle',until:g.time+3};
    frame();
    assert.match(elements.hint.innerHTML,/Poisoned/);
    assert.match(elements.hint.innerHTML,coarse?/Menu.*Make camp/:/T.*Make camp/);
    if(coarse){click('menu');click('camp');}
    else listeners.keydown({key:'t',preventDefault(){}});
    assert.match(elements.modal.innerHTML,/clears poison/);
    click('rest');
    frame();
    assert.equal(g.timers.poison,0);
    assert(g.s.party[0].hp>2);
    assert.doesNotMatch(elements.hint.innerHTML,/Poisoned/);
  });
}
