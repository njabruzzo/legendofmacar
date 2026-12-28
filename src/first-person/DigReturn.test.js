'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Return from The Crossing to a partial dig in Xorn West, touch='+coarse,async()=>{
  const {game:g,listeners,elements:{modal}}=await boot({coarse});
  const click=(cmd,arg='',isConnected=true)=>listeners.click({detail:1,pointerType:coarse?'touch':'mouse',
    target:{closest:()=>({dataset:{cmd,arg},isConnected})}});
  for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
  const id='room-7-4';
  function enter(ix){
    g.s.ix=ix;
    if(!g.floor.visited.includes(ix))g.floor.visited.push(ix);
    Object.assign(g.p,{x:g.area.x,y:g.area.y});
    g.refresh();
  }
  function map(){
    click('map');
    assert(modal.open);
    return modal.innerHTML;
  }
  function ignored(arg=id,connected=true){
    const before=JSON.stringify(g.s);
    click('mapDigPin',arg,connected);
    assert(modal.open);
    assert.equal(JSON.stringify(g.s),before);
  }
  function unavailable(){
    assert.doesNotMatch(map(),/mapDigPin/);
    ignored();
    click('close');
  }

  enter(9);
  g.floor.dig=1;
  g.refresh();
  assert.doesNotMatch(map(),/mapDigPin/);
  click('close');
  enter(4);
  enter(9);
  g.command('pin',0);
  assert.equal(g.floor.pin,0);
  const remote=map();
  assert.match(remote,/data-cmd="mapDigPin" data-arg="room-7-4"/);
  assert.match(remote,/Xorn West · Clear rubble · 1\/3/);
  assert.match(remote,/Mark Xorn West · 1 passage away · Take the west exit/);
  for(const stale of ['room-6-4','room-7-0','4'])ignored(stale);
  click('mapDigPin',id);
  assert(!modal.open);
  assert.equal(g.floor.pin,4);
  click('mapDigPin',id);
  assert.equal(g.floor.pin,4);
  const marked=map();
  assert.match(marked,/data-cmd="mapDigPin"[^>]*>Remove compass marker · Xorn West/);
  assert.match(marked,/◆ Xorn West[^]*?1 passage away · Take the west exit/);
  ignored(id,false);
  click('mapDigPin',id);
  assert(!modal.open);
  assert.equal(g.floor.pin,undefined);
  assert.equal(g.floor.dig,1);
  g.floor.dig=2;
  g.refresh();
  assert.match(map(),/Xorn West · Unearth cache · 2\/3/);
  g.floor.dig=3;
  g.refresh();
  ignored();
  click('close');
  unavailable();
  g.floor.dig=0;
  g.refresh();
  unavailable();
  g.floor.dig=1;
  enter(4);
  unavailable();
});
