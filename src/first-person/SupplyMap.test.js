'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function fixture(coarse){
  const {game:g,listeners,elements}=await boot({coarse});
  const {modal}=elements;
  const click=(cmd,arg)=>listeners.click({
    target:{closest:()=>({dataset:{cmd,arg}})},
    pointerType:coarse?'touch':'mouse',detail:1,clientX:120,clientY:300,timeStamp:500
  });
  function supplies(){
    click('map');
    assert(modal.open);
    return modal.innerHTML.match(/<details class="supplies">([\s\S]*?)<\/details>/)?.[1]||'';
  }
  return {g,modal,click,supplies};
}

for(const coarse of [false,true]){
  test('Supply list follows passage distance and preserves pin actions, touch='+coarse,async()=>{
    const {g,click,supplies}=await fixture(coarse);
    g.floor.visited.push(1,2,4,6);
    const list=supplies();
    const ids=[...list.matchAll(/data-arg="room-1-(\d+)"/g)].map(m=>Number(m[1]));
    assert.deepEqual(ids,[0,1,4,6,2]);
    assert.match(list,/The Cave-In · Tools · 1 passage(?!s)/);
    assert.match(list,/West Cut[^<]* · 3 passages/);
    click('mapSupplyPin','room-1-2');
    assert.equal(g.floor.pin,2);
    assert.match(supplies(),/Remove compass marker · West Cut/);
    click('mapSupplyPin','room-1-2');
    assert.equal(g.floor.pin,undefined);
    assert.deepEqual([...g.floor.searched],[]);
  });

  test('Map bearings follow the nearest local supplies after arrival, touch='+coarse,async()=>{
    const {g,click,supplies}=await fixture(coarse);
    g.floor.visited.push(1);
    const [tall,low]=g.area.props.filter(p=>p.name==='Barrel');
    Object.assign(g.p,{x:low.x,y:low.y+2,yaw:0});
    const list=supplies();
    assert.match(list,/Search here · Barrels[^<]*2 m north · ahead/);
    assert.doesNotMatch(list,/The Cave-In[^<]* m /);
    click('close');
    Object.assign(g.p,{x:tall.x-2,y:tall.y});
    assert.match(supplies(),/Barrels[^<]*2 m east · right/);
    click('mapSupplyPin','room-1-1');
    assert.equal(g.floor.pin,1);
    g.s.ix=1;
    const {x,y}=g.area.tools;
    Object.assign(g.p,{x:x-3,y,yaw:0});
    g.guidance();
    assert.equal(g.floor.pin,undefined);
    assert.match(supplies(),/Search here · Tools[^<]*3 m east · right/);
    click('close');
    g.p.yaw=Math.PI/2;
    assert.match(supplies(),/Tools[^<]*3 m east · ahead/);
    assert.deepEqual([...g.floor.searched],[]);
  });

  test('Map supplies show visited, unsearched tools and barrels only, touch='+coarse,async()=>{
    const {g,click,supplies,modal}=await fixture(coarse);
    g.floor.visited.push(1,2,7);
    g.floor.searched.push(2);
    g.floor.pin=10; // A clue can reveal a destination before the party visits it.
    const list=supplies();
    assert.match(list,/<summary[^>]*>[^<]*Supplies/i);
    assert.match(list,/Search here · Barrel/);
    assert.match(list,/The Cave-In · Tools/);
    assert.match(list,/data-cmd="mapSearch" data-arg="room-1-0"/);
    assert.match(list,/data-cmd="mapSupplyPin" data-arg="room-1-1"/);
    assert.match(list,/data-cmd="mapSupplyPin" data-arg="room-1-7"/);
    assert.match(list,/Enemies present/);
    assert.doesNotMatch(list,/West Cut|Widow|room-1-(2|10)"/);
    for(const arg of ['room-1-0','room-1-2','room-1-10','room-2-7','7']){
      click('mapSupplyPin',arg);
      assert.equal(g.floor.pin,10);
      assert(modal.open);
    }
    click('mapSupplyPin','room-1-7');
    assert.equal(g.floor.pin,7);
    assert(!modal.open);
    click('mapSupplyPin','room-1-7');
    assert.equal(g.floor.pin,7);
    assert.match(supplies(),/Remove compass marker/i);
    click('mapSupplyPin','room-1-7');
    assert.equal(g.floor.pin,undefined);
    assert.deepEqual([...g.floor.searched],[2]);
  });

  test('Map search spends only the current room roll and rejects stale actions, touch='+coarse,async()=>{
    const {g,modal,click,supplies}=await fixture(coarse);
    g.floor.visited.push(1);
    const gold=g.s.bag.gp;
    g.roll=()=>20;
    click('menu');
    click('mapSearch','room-1-0');
    assert(modal.open);
    click('close');
    supplies();
    for(const arg of ['room-2-0','room-1-1','0']){
      click('mapSearch',arg);
      assert(modal.open);
    }
    assert.equal(g.floor.searched.length,0);
    click('mapSearch','room-1-0');
    assert(!modal.open);
    assert.deepEqual([...g.floor.searched],[0]);
    assert.equal(g.s.bag.gp,gold+6);
    click('mapSearch','room-1-0');
    assert.doesNotMatch(supplies(),/mapSearch/);
    click('mapSearch','room-1-0');
    assert(modal.open);
    assert.equal(g.s.bag.gp,gold+6);
    assert.deepEqual([...g.floor.searched],[0]);
    click('close');
    g.floor.searched.push(1);
    supplies();
    assert.doesNotMatch(modal.innerHTML,/class="supplies"/);
  });

  test('Combat keeps unsearched supplies visible without spending a roll, touch='+coarse,async()=>{
    const {g,click,supplies,modal}=await fixture(coarse);
    g.s.combat=true;
    const here=supplies();
    assert.match(here,/Unsearched supplies · 1/);
    assert.match(here,/Here · Barrels · The Deep Seam.*Lose your pursuers first/);
    assert.doesNotMatch(here,/data-cmd/);
    click('mapSearch','room-1-0');
    assert(modal.open);
    assert.deepEqual([...g.floor.searched],[]);
    click('close');
    g.floor.visited.push(1);
    const fighting=supplies();
    assert.match(fighting,/Unsearched supplies · 2/);
    assert.match(fighting,/data-cmd="mapSupplyPin" data-arg="room-1-1"/);
    click('mapSupplyPin','room-1-1');
    assert.equal(g.floor.pin,1);
    g.s.combat=false;
    const safe=supplies();
    assert.match(safe,/Unsearched supplies · 2/);
    assert.match(safe,/Search here · Barrels/);
    click('mapSearch','room-1-0');
    assert.deepEqual([...g.floor.searched],[0]);
    assert.match(supplies(),/Unsearched supplies · 1/);
  });

  test('Combat and rooms without physical supplies cannot offer a map search, touch='+coarse,async()=>{
    const {g,click,supplies,modal}=await fixture(coarse);
    g.s.combat=true;
    assert.doesNotMatch(supplies(),/mapSearch/);
    click('mapSearch','room-1-0');
    assert(modal.open);
    click('close');
    g.s.combat=false;
    g.area.props=g.area.props.filter(p=>p.name!=='Barrel');
    g.area.tools=null;
    supplies();
    assert.doesNotMatch(modal.innerHTML,/class="supplies"/);
    click('mapSearch','room-1-0');
    assert(modal.open);
    assert.equal(g.floor.searched.length,0);
  });
}

test('A repeated tap on map Search cannot open the newly exposed seal',async()=>{
  const {game:g,frame,document,elements,listeners}=await boot({coarse:true,
    audio:{innerWidth:390,innerHeight:844}});
  // Face the concealed seal at King's Stair, as in MenuSearchRepeat.
  g.s.ix=13;
  g.floor.visited.push(13);
  g.refresh();
  Object.assign(g.p,{x:67.73913,y:16.60617,yaw:-.02330193,pitch:-.325485});
  frame(100);
  function tap(cmd,id,at,arg){
    const target={dataset:{cmd,arg},closest(){return this;}};
    document.elementFromPoint=()=>target;
    for(const type of ['pointerdown','pointerup','click'])listeners[type]({
      type,target,pointerType:'touch',pointerId:id,isPrimary:true,isTrusted:true,
      clientX:114,clientY:496,button:0,detail:type==='click'?1:0,
      timeStamp:at+(type==='pointerdown'?0:8)
    });
  }
  tap('map',1,600);
  assert.match(elements.modal.innerHTML,/data-cmd="mapSearch" data-arg="room-1-13"/);
  tap('mapSearch',2,1000,'room-1-13');
  frame(120);
  assert.match(elements.prompt.innerHTML,/Press the glowing seal/);
  tap('use',3,1128);
  assert(!g.floor.open[13]);
  frame(300);
  tap('use',4,1428);
  assert(g.floor.open[13]);
});
