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