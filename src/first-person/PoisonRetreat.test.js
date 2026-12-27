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
    if(coarse){
      click('menu');
      const menu=elements.modal.innerHTML;
      assert.equal(menu.match(/data-cmd="camp"/g)?.length,1);
      assert.match(menu,/Make camp.*poison/i);
      assert(menu.indexOf('data-cmd="camp"')<menu.indexOf('data-cmd="help"'));
      assert(menu.includes('Resume'));
      click('camp');
      assert.equal(g.s.bag.rations,rations);
      assert(g.timers.poison>0);
    }
    else listeners.keydown({key:'t',preventDefault(){}});
    assert.match(elements.modal.innerHTML,/clears poison/);
    click('rest');
    frame();
    assert.equal(g.timers.poison,0);
    assert(g.s.party[0].hp>2);
    assert.doesNotMatch(elements.hint.innerHTML,/Poisoned/);
  });
}

test('Camp keeps its usual menu position when healthy and stays unavailable in combat',async()=>{
  for(const combat of [false,true]){
    const {game:g,elements,listeners}=await boot({coarse:true});
    if(combat){
      g.spawn(0,['orc'],false);
      g.alert(0);
      g.timers.poison=2;
    }
    listeners.click({target:{closest:()=>({dataset:{cmd:'menu'}})},detail:1});
    const menu=elements.modal.innerHTML;
    assert(menu.includes('data-cmd="help"'));
    assert(menu.indexOf('data-cmd="camp"')>menu.indexOf('data-cmd="help"'));
    assert.equal(menu.match(/<button[^>]*data-cmd="camp"[^>]*>/)[0].includes('disabled'),combat);
  }
});
