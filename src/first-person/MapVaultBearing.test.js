'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const coarse of [false,true])test('Map guides only to an opened, unclaimed local vault after reload, touch='+coarse,async()=>{
  const seed=(await boot({coarse})).game;
  seed.floor.searched.push(0);
  const render=async()=>{
    const raw=JSON.stringify(seed.s);
    const h=await boot({coarse,localStorage:{getItem:k=>k===id?raw:null,setItem(){}}});
    const g=h.game;
    Object.assign(g.p,{x:g.area.x,y:g.area.y,yaw:0});
    const before=JSON.stringify(g.s);
    h.listeners.keydown({key:'m',preventDefault(){}});
    assert.equal(JSON.stringify(g.s),before);
    return h.elements.modal.innerHTML;
  };
  assert.doesNotMatch(await render(),/Loot the secret vault/);
  seed.floor.open[0]=true;
  assert.match(await render(),/Loot the secret vault · 7 m west · left/);
  seed.floor.vaults[0]=true;
  assert.doesNotMatch(await render(),/Loot the secret vault/);
});

for(const coarse of [false,true])test('Living guards take priority over vault loot on the map, touch='+coarse,async()=>{
  const {game:seed}=await boot();
  const ix=seed.rooms.find(r=>r.id==='goblin-post').ix;
  seed.s.ix=ix;
  seed.floor.visited.push(ix);
  seed.floor.cleared.push(ix);
  seed.floor.open[ix]=true;
  Object.assign(seed.p,{x:seed.area.x,y:seed.area.y});
  const raw=JSON.stringify(seed.s);
  const {game:g,listeners,elements}=await boot({coarse,localStorage:{getItem:k=>k===id?raw:null,setItem(){}}});
  assert.ok(g.interactionGuarded('vault'));
  listeners.keydown({key:'m',preventDefault(){}});
  assert.match(elements.modal.innerHTML,/Vault · Clear the hall first · [0-9]+ m/);
  assert.doesNotMatch(elements.modal.innerHTML,/Loot the secret vault/);
  assert.ok(!g.floor.vaults[ix]);
});
