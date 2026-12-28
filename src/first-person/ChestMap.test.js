'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Map distinguishes chest loot from the shared room search, touch='+coarse,async()=>{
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
    function faceChest(ix){
      g.s.ix=ix;
      g.refresh();
      const chest=g.items.find(item=>item.ix===ix&&item.act==='chest');
      Object.assign(g.p,{x:chest.x,y:chest.y+1,yaw:0,pitch:0});
      assert(g.world.free(g.p.x,g.p.y,.29));
    }
    g.floor.visited.push(5,15);
    assert.doesNotMatch(map(),/Open chest|Chest guarded/);
    click('close');

    faceChest(5);
    const bearing=/Open chest · 1 m north · ahead/;
    assert.match(map(),bearing);
    click('mapSearch','room-1-5');
    assert(g.floor.searched.includes(5));
    assert(!g.floor.looted.includes(5));
    assert.match(map(),bearing);
    click('close');
    g.command('use');
    assert(g.floor.looted.includes(5));
    assert.doesNotMatch(map(),/Open chest|Chest guarded/);
    click('close');

    faceChest(15);
    const guarded=map();
    assert.match(guarded,/Chest guarded · Clear the hall/);
    assert.doesNotMatch(guarded,/Open chest/);
    click('close');
    g.floor.cleared.push(15);
    for(const foe of g.floor.foes[15])foe.hp=0;
    g.refresh();
    assert.match(map(),bearing);
  });
}
