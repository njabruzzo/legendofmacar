'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');

for(const route of ['stair','lift']){
  test('Macar recalls the dragon drill once on first arrival by '+route,async()=>{
    const data=new Map(),localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const {game:g,elements,listeners}=await bootPlay({localStorage});
    const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:0});
    const memory=/Pordum.*dragon draws breath.*sideways/;
    for(let n=2;n<=8;n++){
      g.floor.lever=true;
      g.command('travel',n);
    }
    if(route==='lift'){
      g.s.party[1].up=true;
      g.chooseScout(1);
    }
    g.floor.guard=g.floor.lever=route==='lift';
    g.floor.boss=route==='stair';
    g.refresh();
    const exit=g.items.find(i=>i.act===route);
    g.s.ix=exit.ix;
    const yaw=Math.atan2(exit.x-g.area.x,g.area.y-exit.y);
    Object.assign(g.p,{x:exit.x-1.2*Math.sin(yaw),y:exit.y+1.2*Math.cos(yaw),yaw});
    assert.equal(g.nearby(),exit);
    click('use');
    assert.equal(elements.modal.className,'descend');
    assert.doesNotMatch(elements.modal.innerHTML,memory);
    click('go','9');
    assert.equal(g.s.n,9);
    assert.equal(elements.modal.open,false);
    assert.match(elements.notice.innerHTML,memory);
    assert.ok(g.s.log.some(t=>t.startsWith('Floor 9')));
    const restored=await bootPlay({localStorage});
    assert.equal(restored.game.s.n,9);
    assert.doesNotMatch(restored.elements.notice?.innerHTML||'',memory);
    restored.listeners.keydown({key:'j',preventDefault(){}});
    assert.match(restored.elements.modal.innerHTML,memory);
    assert.equal(restored.game.s.log.filter(t=>memory.test(t)).length,1);
    for(const floor of [8,9]){
      const lift=g.items.find(i=>i.act==='return');
      g.s.ix=lift.ix;
      const facing=Math.atan2(lift.x-g.area.x,g.area.y-lift.y);
      Object.assign(g.p,{x:lift.x-1.2*Math.sin(facing),y:lift.y+1.2*Math.cos(facing),yaw:facing});
      assert.equal(g.nearby(),lift);
      click('use');
      click('go',String(floor));
      assert.equal(g.s.n,floor);
    }
    assert.equal(g.s.n,9);
    assert.doesNotMatch(elements.notice.innerHTML,memory);
    assert.equal(g.s.log.filter(t=>memory.test(t)).length,1);
  });
}
