'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('The Deep Seam can be marked only while its open vault remains unlooted and remote, touch='+coarse,async()=>{
  const {game:g,frame,listeners,elements:{modal}}=await boot({coarse});
  const click=(cmd,arg='',isConnected=true)=>listeners.click({detail:cmd==='use'?0:1,pointerType:coarse?'touch':'mouse',
    target:{closest:()=>({dataset:{cmd,arg},isConnected})}});
  const {ix,secret}=g.area;
  const next=g.room.exits.find(id=>id>=0);
  const id='room-1-'+ix;
  const pin=/data-cmd="mapVaultPin" data-arg="room-1-0"/;
  function enter(room){
    g.s.ix=room;
    if(!g.floor.visited.includes(room))g.floor.visited.push(room);
    Object.assign(g.p,{x:g.area.x,y:g.area.y});
    g.refresh();
  }
  function map(){
    click('map');
    assert(modal.open);
    return modal.innerHTML;
  }
  function ignored(arg=id){
    const saved=JSON.stringify(g.s);
    click('mapVaultPin',arg);
    assert(modal.open);
    assert.equal(JSON.stringify(g.s),saved);
  }

  enter(next);
  const closed=map();
  assert.match(closed,/data-cmd="mapSupplyPin" data-arg="room-1-0"/);
  assert.doesNotMatch(closed,/mapVaultPin|Open vault/);
  ignored();
  click('close');

  enter(ix);
  Object.assign(g.p,{x:secret.x+1.5,y:secret.y,yaw:-Math.PI/2,pitch:0});
  frame(100);
  assert.equal(g.nearby()?.act,'panel');
  click('use');
  assert(g.floor.open[ix]);
  const local=map();
  assert.match(local,/Loot the secret vault · \d+ m/);
  assert.doesNotMatch(local,pin);
  ignored();
  click('close');

  enter(next);
  const remote=map();
  assert.match(remote,pin);
  assert.match(remote,/Mark The Deep Seam · Open vault · 1 passage away · Take the south exit/);
  assert.match(remote,/data-cmd="mapSupplyPin" data-arg="room-1-0"/);
  for(const stale of ['room-2-0','room-1-999','0'])ignored(stale);
  click('mapVaultPin',id);
  assert(!modal.open);
  assert.equal(g.floor.pin,ix);
  click('mapVaultPin',id);
  assert.equal(g.floor.pin,ix);
  assert.match(map(),/Remove compass marker · The Deep Seam · Open vault · 1 passage away · Take the south exit/);
  // A queued click from the previous map must not clear the new marker.
  click('mapVaultPin',id,false);
  assert.equal(g.floor.pin,ix);
  assert(modal.open);
  click('mapVaultPin',id);
  assert.equal(g.floor.pin,undefined);
  assert(!g.floor.vaults[ix]);
  assert(!g.floor.searched.includes(ix));

  enter(ix);
  for(let i=0;i<15;i++)frame(100);
  const chest=g.items.find(o=>o.ix===ix&&o.act==='vault');
  Object.assign(g.p,{x:chest.x+1.5,y:chest.y,yaw:-Math.PI/2,pitch:-.45});
  frame(100);
  assert.equal(g.nearby()?.act,'vault');
  click('use');
  assert(g.floor.vaults[ix]);
  enter(next);
  const empty=map();
  assert.doesNotMatch(empty,/mapVaultPin|Open vault/);
  assert.match(empty,/data-cmd="mapSupplyPin" data-arg="room-1-0"/);
  ignored();
});
