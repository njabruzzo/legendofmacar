'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Map shows an escape route and distinguishes pursuit from local defenders, touch='+coarse,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({
      target:{closest:()=>({dataset:{cmd,arg}})},pointerType:coarse?'touch':'mouse',
      detail:1,clientX:120,clientY:300,timeStamp:500
    });
    const map=()=>{
      click('map');
      assert(elements.modal.open);
      return elements.modal.innerHTML;
    };
    g.s.ix=8;
    g.floor.visited.push(5,8,15);
    g.refresh();
    g.s.combat=true;
    const chase=map();
    assert.match(chase,/Compass hidden in combat/);
    assert.doesNotMatch(chase,/follow the compass|mark it on the compass/);
    assert.match(chase,/Supply Niche · Tools · 1 passage away · Take the south exit/);
    click('mapSupplyPin','room-1-5');
    assert.equal(g.floor.pin,5);
    assert.match(map(),/◆ Supply Niche.*Take the south exit/);
    click('close');

    g.s.ix=5;
    g.refresh();
    const rat=g.floor.foes[8][0];
    rat.mode='chase';
    const refuge=map();
    assert.match(refuge,/Chest · Lose your pursuers first/);
    assert.doesNotMatch(refuge,/Chest guarded|Open chest|data-cmd="mapSearch"/);
    click('close');
    g.s.combat=false;
    assert.match(map(),/Open chest/);
    click('close');

    g.s.ix=15;
    g.refresh();
    g.s.combat=true;
    assert.match(map(),/Chest guarded · Clear the hall/);
    assert.deepEqual([...g.floor.searched],[]);
    assert.deepEqual([...g.floor.looted],[]);
  });
}
