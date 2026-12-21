'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Menu identifies the next guide and warns before solo travel, touch='+coarse,async()=>{
    const {game:g,elements,listeners:l}=await boot({coarse});
    const click=cmd=>l.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    const menu=()=>{
      if(coarse)click('menu');else l.keydown({key:'Escape',preventDefault(){}});
      return elements.modal.innerHTML.match(/<button [^>]*data-cmd="scout"[^>]*>/)[0];
    };
    assert.match(menu(),/disabled/);
    click('close');
    for(const i of [1,2])g.s.party[i].up=true;
    g.s.combat={round:1};
    g.s.scout=1;
    for(const [label,index] of [['Let Fendur lead',2],['Walk alone',0],['Let Pordum lead',1]]){
      assert(menu().includes('aria-label="'+label+'"'));
      click('scout');
      assert.equal(g.s.scout,index);
    }
    g.s.party[1].hp=0;
    assert.match(menu(),/Let Fendur lead/);
    click('scout');
    assert.equal(g.s.scout,2);
    g.s.party[2].hp=0;
    assert.match(menu(),/disabled/);
  });
}

for(const cmd of ['scout','rally'])test('A cancelled menu cannot change the company via '+cmd,async()=>{
  const {game:g,elements,listeners}=await boot({coarse:true});
  g.s.party[1].up=g.s.party[2].up=true;
  g.chooseScout(1);
  const button={dataset:{cmd}};
  const click=b=>listeners.click({target:{closest:()=>b},detail:1});
  const open=()=>click({dataset:{cmd:'menu'}});
  open();
  elements.modal.contains=b=>b===button;
  click({dataset:{cmd:'close'}});
  click(button);
  assert.equal(g.s.scout,1);
  assert.ok(!g.assembly);
  open();
  const fresh={dataset:{cmd}};
  elements.modal.contains=b=>b===fresh;
  click(button);
  assert.ok(elements.modal.open);
  click(fresh);
  assert.ok(!elements.modal.open);
  if(cmd==='scout')assert.equal(g.s.scout,2);
  else assert.ok(g.assembly);
});
