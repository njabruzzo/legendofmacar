'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Pack camp previews are reversible and only dawn spends a ration, touch='+coarse,async()=>{
    const {game:g,listeners,elements:{modal}}=await boot({coarse});
    const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},
      detail:coarse?1:0,pointerType:coarse?'touch':''});
    const preview=()=>{
      assert.equal(modal.className,'pack');
      assert.match(modal.innerHTML,/data-cmd="camp" data-arg="pack"[^>]*>Make camp/);
      click('camp','pack');
      assert.equal(modal.className,'camp');
      assert.match(modal.innerHTML,/data-cmd="pack" data-arg="camp"[^>]*>Back to pack<\/button>/);
    };
    const hero=g.s.party[0];
    for(const food of [2,0]){
      const day=g.s.days;
      hero.hp=1;
      g.s.bag.rations=food;
      click('pack');
      preview();
      click('pack','camp');
      click('rest'); // A late confirmation must not rest from the pack.
      assert.equal(g.s.days,day);
      assert.equal(g.s.bag.rations,food);
      assert.equal(hero.hp,1);
      preview();
      assert.ok(modal.innerHTML.includes('Rest until dawn · '+(food?'Spend 1 of 2 rations':'Cold camp')));
      click('rest');
      assert.equal(g.s.days,day+1);
      assert.equal(g.s.bag.rations,food?1:0);
      assert.equal(hero.hp,food?hero.max:1+Math.ceil(hero.max*.4));
    }
  });

  test('Pack cannot start camp in combat, touch='+coarse,async()=>{
    const {game:g,listeners,elements:{modal}}=await boot({coarse});
    const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    g.s.combat={round:1};
    click('pack');
    assert.equal(modal.className,'pack');
    assert.doesNotMatch(modal.innerHTML,/data-cmd="camp"/);
    click('camp','pack');
    assert.equal(modal.className,'pack');
  });
}

test('T from Pack and I or P from camp preserve native Tab and ignore key repeats',async()=>{
  const {game:g,listeners,elements:{modal}}=await boot();
  const day=g.s.days,food=g.s.bag.rations;
  function key(key,options={}){
    let prevented=false;
    listeners.keydown({key,...options,preventDefault(){prevented=true;}});
    return prevented;
  }
  function check(panel){
    for(const shiftKey of [false,true])assert.equal(key('Tab',{shiftKey}),false);
    for(const k of ['t','i','p']){
      key(k,{repeat:true});
      assert(modal.open);
      assert.equal(modal.className,panel);
    }
  }
  key('i');
  for(const back of ['i','p']){
    check('pack');
    key('t');
    check('camp');
    assert.match(modal.innerHTML,/data-cmd="pack" data-arg="camp"[^>]*>Back to pack<\/button>/);
    key(back);
    assert(modal.open);
    assert.equal(modal.className,'pack');
  }
  assert.equal(g.s.days,day);
  assert.equal(g.s.bag.rations,food);
});

test('Delayed camp and pack buttons cannot reopen dismissed dialogs',async()=>{
  const {game:g,listeners,elements:{modal}}=await boot();
  const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  click('pack');
  click('close');
  click('camp','pack');
  assert(!modal.open);
  const day=g.s.days;
  click('pack');
  click('camp','pack');
  click('rest');
  assert.equal(g.s.days,day+1);
  click('pack','camp');
  assert(!modal.open);
});

test('Camp from Pack focuses the preview title and returns focus to Make camp',async()=>{
  const {listeners,elements:{modal},document}=await boot();
  const control=name=>({name,focus(){document.activeElement=this;}});
  const title=control('title'),camp=control('Make camp'),rest=control('Rest'),close=control('Close');
  modal.querySelector=selector=>{
    if(selector==='#dialog-title')return title;
    if(selector==='[data-cmd="camp"]'&&modal.className==='pack')return camp;
    if(selector==='.primary:not(:disabled)'&&modal.className==='camp')return rest;
    if(selector==='button:not(:disabled)')return close;
    return null;
  };
  const key=key=>listeners.keydown({key,preventDefault(){}});
  key('i');
  key('t');
  assert.equal(document.activeElement,title);
  assert.ok(title.tabIndex===-1||/<h1 [^>]*tabindex="-1"/.test(modal.innerHTML));
  key('i');
  assert.equal(document.activeElement,camp);
  key('i');
  key('t');
  assert.equal(document.activeElement,rest);
});
