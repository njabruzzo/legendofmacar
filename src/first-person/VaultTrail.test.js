'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');
for(const coarse of [false,true])test('Vault trail preserves or replaces a pin by choice, coarse='+coarse,async()=>{
  const saved=new Map(),localStorage={getItem:key=>saved.get(key)??null,setItem:(key,v)=>saved.set(key,v)};
  const {game:g,elements,frame,listeners}=await boot({coarse,localStorage});
  const key=key=>listeners.keydown({key,preventDefault(){}});
  const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:0});
  const use=()=>coarse?click('use'):key('e');
  const modal=elements.modal;
  g.s.ix=1;
  Object.assign(g.p,{x:31.26,y:50.8,yaw:-Math.PI/2});
  g.command('pin',3);
  use();
  assert.equal(modal.className,'remains');
  assert.match(modal.innerHTML,/The Deep Seam/);
  assert.match(modal.innerHTML,/Replace compass marker/);
  assert.doesNotMatch(modal.innerHTML,/west wall/);
  const time=g.time;
  frame();frame();
  assert.equal(g.time,time);
  key('e');
  assert.equal(modal.open,false);
  assert.equal(g.floor.pin,3);
  g.s.party[1].up=true;
  use();
  assert.match(modal.innerHTML,/Pordum.*west wall/);
  assert.match(modal.innerHTML,/data-cmd="pin" data-arg="0"/);
  click('pin','0');
  assert.equal(modal.open,false);
  assert.equal(g.floor.pin,0);
  assert.equal((await boot({localStorage})).game.floor.pin,0);
  use();
  assert.match(modal.innerHTML,/Already marked/);
  assert.doesNotMatch(modal.innerHTML,/data-cmd="pin"/);
  click('close');
  g.floor.open[0]=true;
  use();
  assert.match(modal.innerHTML,/west wall is open/);
  click('close');
  for(const a of g.world.areas)if(a.secret)g.floor.vaults[a.ix]=true;
  use();
  assert.match(modal.innerHTML,/every vault/);
  assert.doesNotMatch(modal.innerHTML,/data-cmd="pin"/);
});

test('The pens and guard posts have distinct landmarks on the map and compass',async()=>{
  const {game:g,elements,listeners}=await boot();
  const landmarks={
    4:{'moved-wargs-deep':'Scarred Worg Pens','moved-wargs-mid':'Worg Crossroads','moved-wargs-east':'Rusted Worg Pens'},
    8:{duergar:'Ruby Watch',umberhulk:'The Broken Watch'},
    9:{firegiant:'Hoard Watch',hellHound:'Forge Watch'},
    10:{wraith:'The Outer Guard'}
  };
  const key=key=>listeners.keydown({key,preventDefault(){}});
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.lever=true;g.travel(n);}
    assert.equal(new Set(g.rooms.map(r=>r.name)).size,g.rooms.length,'Unique names on floor '+n);
    if(!landmarks[n])continue;
    for(const [id,name] of Object.entries(landmarks[n])){
      const room=g.rooms.find(r=>r.id===id);
      assert.equal(room.name,name);
      if(n===9)assert.ok(g.world.areas[room.ix].secret,'Both guard posts retain their vaults');
      g.floor.visited.push(room.ix);
      g.command('pin',room.ix);
      assert.equal(g.guide.name,name);
      key('m');
      assert.ok(elements.modal.innerHTML.includes('◆ '+name));
      key('m');
    }
  }
});
