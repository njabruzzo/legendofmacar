'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('Touch room list offers exactly the visible map actions across ten floors',async()=>{
  const {game:g,elements,listeners}=await boot({coarse:true});
  const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  const actions=html=>Array.from(html.matchAll(/data-cmd="pin" data-arg="(\d+)" aria-label="([^"]+)"/g),m=>[m[1],m[2]]);
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.lever=true;g.travel(n);}
    for(const full of [false,true]){
      if(full)g.floor.visited=g.rooms.map(r=>r.ix);
      click('map');
      const [map,list]=elements.modal.innerHTML.split('<details class="destinations">');
      assert(list);
      assert.deepEqual(actions(list),actions(map));
      if(full)assert.equal(actions(list).length,g.rooms.length);
      else assert.match(list,/Mark unexplored room/);
      click('close');
    }
  }
});

test('A compass marker preserves warnings for known rooms with surviving enemies',async()=>{
  const {game:g,elements,listeners}=await boot({coarse:true});
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  const ix=g.rooms.find(r=>g.floor.foes[r.ix]?.length>1).ix;
  g.floor.pin=ix;
  g.guidance();
  function buttons(){
    click('map');
    const html=elements.modal.innerHTML;
    click('close');
    const matches=html.match(new RegExp('<button [^>]*data-cmd="pin" data-arg="'+ix+'"[^>]*>[^<]*</button>','g'));
    assert.equal(matches.length,2);
    return matches;
  }
  for(const button of buttons())assert.doesNotMatch(button,/⚠|Enemies present/);
  g.floor.visited.push(ix);
  const [label,choice]=buttons();
  assert.match(label,/>◆ ⚠ /);
  for(const button of [label,choice])assert.match(button,/aria-label="[^"]+Enemies present"/);
  assert.match(choice,/>[^<]+Enemies present</);
  // A stale room bonus cannot hide a surviving escort.
  g.floor.cleared.push(ix);
  g.floor.foes[ix][0].hp=0;
  assert.match(buttons()[0],/⚠/);
  for(const foe of g.floor.foes[ix])foe.hp=0;
  for(const button of buttons())assert.doesNotMatch(button,/⚠|Enemies present/);
});
