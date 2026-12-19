'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Cancelled or repeated Rest cannot spend another ration, touch='+coarse,async()=>{
    const {game:g,listeners}=await boot({coarse});
    const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    const day=g.s.days;
    g.s.bag.rations=2;
    click('camp');click('close');click('rest');
    assert.equal(g.s.days,day);
    assert.equal(g.s.bag.rations,2);
    click('camp');click('rest');click('rest');
    assert.equal(g.s.days,day+1);
    assert.equal(g.s.bag.rations,1);
  });
  test('Leaving the Bone Crown undecided preserves both choices, touch='+coarse,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    g.s.ix=g.rooms.find(r=>r.action==='crown').ix;
    g.s.look=null;
    for(const defender of g.floor.foes[g.s.ix])defender.hp=0;
    g.cleanup();
    assert(g.floor.cleared.includes(g.s.ix));
    g.nearby=()=>({act:'crown'});
    click('use');
    assert.match(elements.modal.innerHTML,/Wear it/);
    click('close');
    const xp=g.s.xp;
    click('chooseCrown','break');
    assert.equal(g.s.xp,xp);
    assert.equal(g.active(),'crown');
    click('use');click('chooseCrown','wear');
    assert.equal(g.s.flags.crownChoice,'wear');
  });
}