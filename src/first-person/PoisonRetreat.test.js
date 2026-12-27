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
      assert.match(menu,/2 HP at risk/);
      assert.match(menu,/Make camp.*Rest clears poison/);
      assert(menu.indexOf('data-cmd="camp"')<menu.indexOf('data-cmd="help"'));
      assert(menu.includes('Resume'));
      click('camp');
      assert.equal(g.s.bag.rations,rations);
      assert(g.timers.poison>0);
    }else listeners.keydown({key:'t',preventDefault(){}});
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

test('Opening poisoned camp focuses the preview before a ration can be spent',async()=>{
  const {game:g,elements:{modal},listeners,document}=await boot();
  g.timers.poison=3;
  const title={focus(){document.activeElement=this;}};
  const rest={focus(){document.activeElement=this;}};
  modal.querySelector=selector=>selector==='#dialog-title'?title:selector==='.primary:not(:disabled)'?rest:null;
  listeners.keydown({key:'t',preventDefault(){}});
  assert.equal(document.activeElement,title);
  assert.equal(title.tabIndex,-1);
});

test('Graphics retry does not leave Resume focused during a poisoned pause',async()=>{
  const {game:g,elements:{modal,scene},view,listeners}=await boot();
  g.timers.poison=3;
  let focused;
  modal.querySelector=selector=>({
    insertAdjacentHTML(){},remove(){},focus(){focused=selector;}
  });
  const click=cmd=>listeners.click({detail:0,target:{closest:()=>({dataset:{cmd}})}});
  click('menu');
  const prepare=view.prepare;
  scene.events.webglcontextlost({preventDefault(){}});
  view.prepare=()=>{throw Error('Device unavailable');};
  scene.events.webglcontextrestored();
  assert.equal(focused,'[data-cmd="retryGraphics"]');
  view.prepare=prepare;
  click('retryGraphics');
  assert.equal(focused,'.relief [data-cmd="camp"]');
  assert.equal(g.timers.poison,3);
});
