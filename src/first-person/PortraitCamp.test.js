'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const rations of [0,2]){
  test('A dispersed portrait opens camp before spending a ration, touch='+coarse+', food='+rations,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    const spirit=g.s.party[2],day=g.s.days;
    Object.assign(spirit,{up:true,hp:0});
    g.s.bag.rations=rations;
    click('hero','2');
    assert.match(elements.modal.innerHTML,/data-cmd="camp"/);
    assert.match(elements.modal.innerHTML,/data-cmd="pack"/);
    click('camp');
    assert.equal(elements.modal.className,'camp');
    assert.match(elements.modal.innerHTML,/Rest until dawn/);
    click('close');
    assert.equal(g.s.days,day);
    assert.equal(spirit.hp,0);
    assert.equal(g.s.bag.rations,rations);
    click('hero','2');click('camp');click('rest');
    assert(spirit.hp>0);
    assert.equal(g.s.days,day+1);
    assert.equal(g.s.bag.rations,Math.max(0,rations-1));
    click('hero','2');
    assert.doesNotMatch(elements.modal.innerHTML,/data-cmd="camp"/);
  });
}

test('A buried brother or an active battle cannot offer camp from a portrait',async()=>{
  const {game:g,listeners,elements}=await boot();
  const inspect=()=>listeners.click({target:{closest:()=>({dataset:{cmd:'hero',arg:'2'}})},detail:1});
  inspect();
  assert.doesNotMatch(elements.modal.innerHTML,/data-cmd="camp"/);
  g.s.combat={round:1};
  Object.assign(g.s.party[2],{up:true,hp:0});
  inspect();
  assert.doesNotMatch(elements.modal.innerHTML,/data-cmd="camp"/);
});

for(const rations of [0,1])test('Camp identifies returning spirits and their dawn health, food='+rations,async()=>{
  const {game:g,listeners,elements}=await boot({coarse:true});
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  const [,buried,fendur,orbo,standing]=g.s.party;
  buried.hp=0;
  for(const p of [fendur,orbo])Object.assign(p,{hp:0,up:true});
  standing.up=true;
  g.s.bag.rations=rations;
  click('camp');
  const preview=elements.modal.innerHTML;
  assert.ok(preview.includes(rations?'1 ration<':'0 rations<'));
  assert.equal(fendur.hp+orbo.hp,0);
  click('rest');
  assert.ok(preview.includes('Fendur · '+fendur.hp+' HP'));
  assert.ok(preview.includes('Orbo · '+orbo.hp+' HP'));
  assert.doesNotMatch(preview,/Pordum · \d+ HP|Talpor · \d+ HP/);
  click('camp');
  assert.doesNotMatch(elements.modal.innerHTML,/Returning at dawn/);
});
