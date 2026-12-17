'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

test('Ember Hall guidance follows its own salamander and survives a return by lift',async()=>{
  const {game:g,elements,listeners}=await boot();
  function journal(){
    const key=()=>listeners.keydown({key:'j',preventDefault(){}});
    key();
    const text=elements.modal.innerHTML;
    key();
    return text;
  }
  for(let n=2;n<=6;n++){
    g.floor.lever=true;
    g.command('travel',n);
    if(n<6)assert.doesNotMatch(journal(),/quenching pool/);
  }
  const hall=g.rooms.find(r=>r.id==='ember-hall');
  const area=g.world.areas[hall.ix];
  assert.ok(g.pool.x<area.x&&g.pool.y<area.y,'The pool is northwest of the hall centre');
  const escort=g.mobs.find(m=>m.ix===hall.ix&&m.key==='salamander');
  assert.match(journal(),/Ember Hall.*northwest.*quenching pool.*flare.*salamander/);
  escort.hp=0;
  g.cleanup();
  assert.ok(g.mobs.some(m=>m.key==='salamander'&&m.hp>0),'The Chapel still has a salamander');
  g.command('travel',5);
  assert.doesNotMatch(journal(),/quenching pool/);
  g.command('travel',6);
  assert.match(journal(),/quenching pool/);
  assert.doesNotMatch(journal(),/salamander can still/);
  g.mobs.find(m=>m.key==='emberLord').hp=0;
  g.cleanup();
  assert.doesNotMatch(journal(),/quenching pool/);
});
