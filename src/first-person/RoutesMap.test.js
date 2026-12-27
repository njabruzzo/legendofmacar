'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function fixture(coarse){
  const {game:g,listeners,elements:{modal}}=await boot({coarse});
  const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},
    detail:coarse?1:0,pointerType:coarse?'touch':''});
  function routes(){
    click('map');
    assert(modal.open);
    return modal.innerHTML.match(/<details class="routes">([\s\S]*?)<\/details>/)?.[1]||'';
  }
  return {g,modal,click,routes};
}

for(const coarse of [false,true]){
  test('Routes do not reveal unseen exits or replace ordinary room pins, touch='+coarse,async()=>{
    const {g,modal,click,routes}=await fixture(coarse);
    g.floor.pin=12;
    routes();
    assert.doesNotMatch(modal.innerHTML,/class="routes"/);
    click('mapRoutePin','room-1-13');
    assert(modal.open);
    assert.equal(g.floor.pin,12);
    click('pin','1');
    assert.equal(g.floor.pin,1);
    g.floor.visited.push(12);
    const list=routes();
    assert.match(list,/Ruby Door/i);
    assert.doesNotMatch(list,/Arrival lift|King’s Stair|room-1-13"/i);
    assert.match(list,/data-cmd="mapRoutePin" data-arg="room-1-12"/);
    for(const arg of ['room-1-0','room-1-13','room-2-12','12']){
      click('mapRoutePin',arg);
      assert.equal(g.floor.pin,1);
      assert(modal.open);
    }
    click('mapRoutePin','room-1-12');
    assert.equal(g.floor.pin,12);
    assert(!modal.open);
    click('mapRoutePin','room-1-12');
    assert.equal(g.floor.pin,12);
    routes();
    click('mapRoutePin','room-1-12');
    assert.equal(g.floor.pin,undefined);
    assert.equal(g.s.n,1);
    assert(!g.s.combat);
    assert(!g.floor.guard&&!g.floor.lever);
  });

  test('Map follows the ruby guard and lever without operating either exit, touch='+coarse,async()=>{
    const {g,modal,click,routes}=await fixture(coarse);
    g.floor.lever=true;
    g.travel(2);
    const door=g.items.find(i=>i.act==='door').ix;
    const stair=g.items.find(i=>i.act==='stair').ix;
    g.floor.visited.push(door,stair);
    const list=routes();
    assert.match(list,/Arrival lift/i);
    assert.match(list,/Ruby Door/i);
    assert(list.includes('Stair sealed · '+g.stairRequirement));
    assert.match(list,/Touch the ruby/i);
    assert.doesNotMatch(list,/data-cmd="mapRoutePin" data-arg="room-2-0"|data-cmd="(?:go|use)"/);
    click('mapRoutePin','room-2-0');
    assert(modal.open);
    click('close');
    // A surviving ruby guardian changes the instruction before the lever is free.
    const guards=g.floor.foes[door];
    g.floor.foes[door]=[{guard:true,hp:1}];
    const guarded=routes();
    assert.match(guarded,/Defeat the guard/i);
    assert.match(guarded,/Enemies present/i);
    assert.doesNotMatch(guarded,/Touch the ruby|Throw lever/i);
    click('close');
    g.floor.foes[door]=guards;
    g.floor.guard=true;
    g.refresh();
    assert.match(routes(),/Throw lever/i);
    click('mapRoutePin','room-2-'+door);
    assert.equal(g.floor.pin,door);
    assert(!g.floor.lever);
    g.floor.lever=true;
    g.refresh();
    const ready=routes();
    assert.match(ready,/Ruby lift · Descend/i);
    assert.match(ready,/Stair sealed/i);
    assert(!g.stair);
    click('mapRoutePin','room-2-'+stair);
    assert.equal(g.floor.pin,stair);
    g.floor.boss=true;
    g.refresh();
    assert.match(routes(),/Stair · Descend/i);
    assert.equal(g.s.n,2);
    assert.equal(g.s.ix,0);
    assert(!g.s.floors[3]);
    assert(!g.fx.travel);
  });

  test('Floor X marks the Stair Chamber as a return lift, touch='+coarse,async()=>{
    const {g,click,routes}=await fixture(coarse);
    for(let n=2;n<=10;n++){g.floor.lever=true;g.travel(n);}
    const landing=g.items.find(i=>i.act==='return'&&i.ix!==0).ix;
    g.floor.visited.push(landing);
    const list=routes();
    assert.match(list,/Arrival lift/i);
    assert.match(list,/Return lift/i);
    assert.doesNotMatch(list,/Descend|floor (?:11|XI)\b|data-cmd="go"/i);
    click('mapRoutePin','room-10-'+landing);
    assert.equal(g.floor.pin,landing);
    assert.equal(g.s.n,10);
    assert.equal(g.s.ix,0);
    assert(!g.fx.travel);
  });
}
