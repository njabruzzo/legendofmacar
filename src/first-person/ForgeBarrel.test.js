'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

function actions({listeners},coarse){
  const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:coarse?1:0});
  const key=key=>listeners.keydown({key,preventDefault(){}});
  return {click,forge:()=>coarse?click('forge'):key('k'),search:()=>coarse?click('search'):key('f')};
}

for(const [n,label] of [[1,'Search barrels'],[4,'Search barrel']]){
  const arg=n+':16';
  const offer=new RegExp('data-cmd="forgeBarrel" data-arg="'+arg+'"[^>]*>'+label+'<');
  for(const coarse of [false,true])test((coarse?'Touch':'Keyboard')+' shares the Floor '+n+' forge barrel roll with room search across reload',async()=>{
    const data=new Map();
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const play=await boot({coarse,localStorage});
    const {game:g,elements:{modal}}=play;
    for(let i=2;i<=n;i++){g.floor.lever=true;g.travel(i);}
    g.s.ix=16;
    Object.assign(g.p,{x:g.area.x,y:g.area.y});
    const {click,forge,search}=actions(play,coarse);
    const cache=coarse===(n===4);
    const expected={...g.s.bag};
    if(cache){
      expected.gp+=5+n;
      for(const item of ['barley','resin','potion','rations'])expected[item]++;
    }else expected.timber++;
    let rolls=0;
    g.rng=()=>{rolls++;return cache ? .9 : .05;};
    forge();
    assert.match(modal.innerHTML,offer);
    click('forgeBarrel',arg);
    assert.ok(modal.open);
    assert.match(modal.innerHTML,cache?/role="status".*Cache/:/role="status".*sound timber/);
    assert.doesNotMatch(modal.innerHTML,/data-cmd="forgeBarrel"/);
    click('forgeBarrel',arg);
    click('close');
    search();
    assert.equal(rolls,1);
    assert.deepEqual([...g.floor.searched],[16]);
    assert.deepEqual({...g.s.bag},expected);
    play.frame(2500);
    const resumed=await boot({coarse,localStorage});
    const next=actions(resumed,coarse);
    assert.equal(resumed.game.s.n+':'+resumed.game.s.ix,arg);
    assert.deepEqual([...resumed.game.floor.searched],[16]);
    next.forge();
    assert.ok(resumed.elements.modal.open);
    assert.doesNotMatch(resumed.elements.modal.innerHTML,/data-cmd="forgeBarrel"/);
    next.click('forgeBarrel',arg);
    next.click('close');
    next.search();
    assert.deepEqual({...resumed.game.s.bag},expected);
  });
}

test('Crafting rejects stale, mismatched and combat barrel searches, including a room searched first',async()=>{
  const play=await boot();
  const {game:g,elements:{modal}}=play;
  const {click,forge,search}=actions(play,false);
  g.s.ix=16;
  const before={...g.s.bag};
  forge();
  assert.match(modal.innerHTML,/data-cmd="forgeBarrel"/);
  click('forgeBarrel','4:16');
  click('forgeBarrel','1:15');
  click('forgeSearch','1:16');
  g.s.ix=0;
  click('forgeBarrel','1:16');
  click('forgeBarrel','1:0');
  g.s.ix=16;
  g.s.combat={};
  click('forgeBarrel','1:16');
  g.s.combat=null;
  click('close');
  click('forgeBarrel','1:16');
  assert.deepEqual([...g.floor.searched],[]);
  assert.deepEqual({...g.s.bag},before);
  search();
  assert.deepEqual([...g.floor.searched],[16]);
  const after={...g.s.bag};
  forge();
  assert.ok(modal.open);
  assert.doesNotMatch(modal.innerHTML,/data-cmd="forgeBarrel"/);
  click('forgeBarrel','1:16');
  assert.deepEqual({...g.s.bag},after);
});
