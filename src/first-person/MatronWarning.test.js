'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');

for(const route of ['stair','lift']){
  test('The Matron’s orders precede the first '+route+' descent and the journal tracks the mage',async()=>{
    const saves=new Map(),localStorage={getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v)};
    const {game:g,elements,listeners}=await bootPlay({localStorage});
    const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:0});
    const modal=elements.modal;
    for(let n=2;n<=4;n++){
      g.floor.lever=true;
      g.command('travel',n);
    }
    g.floor.guard=g.floor.lever=route==='lift';
    g.floor.boss=route==='stair';
    g.refresh();
    function descend(){
      const exit=g.items.find(i=>i.act===route);
      g.s.ix=exit.ix;
      const yaw=Math.atan2(exit.x-g.area.x,g.area.y-exit.y);
      Object.assign(g.p,{x:exit.x-1.2*Math.sin(yaw),y:exit.y+1.2*Math.cos(yaw),yaw});
      assert.ok(g.world.free(g.p.x,g.p.y));
      assert.equal(g.nearby(),exit);
      click('use');
      assert.equal(modal.className,'descend');
    }
    descend();
    assert.match(modal.innerHTML,/Matron.*Mage Gallery.*lightning.*rise.*shield/i);
    assert.match(modal.innerHTML,/arrival lift/);
    click('go','5');
    assert.equal(g.s.n,5);
    const restored=await bootPlay({localStorage});
    restored.listeners.keydown({key:'j',preventDefault(){}});
    assert.equal(restored.game.s.n,5);
    assert.match(restored.elements.modal.innerHTML,/Mage Gallery.*marked ground/);
    const gallery=g.rooms.find(r=>r.id==='mage-gallery');
    assert.equal(g.rooms[gallery.exits[1]].id,'forge');
    click('journal');
    assert.match(modal.innerHTML,/Mage Gallery.*west.*Field Forge.*marked ground/);
    click('close');
    g.mobs.find(m=>m.key==='drowMage').hp=0;
    g.cleanup();
    assert.equal(g.floor.boss,false);
    click('journal');
    assert.doesNotMatch(modal.innerHTML,/marked ground/);
    click('close');
    g.command('travel',4);
    descend();
    assert.doesNotMatch(modal.innerHTML,/Mage Gallery/);
  });
}
