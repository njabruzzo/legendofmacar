'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('The Chronicle records each defeated foe’s actual gold and materials once',async()=>{
  const {game:g,listeners,elements}=await boot();
  const gold=g.s.bag.gp;
  const rolls=[2,5,1,6];
  g.roll=n=>{assert.equal(n,6);return rolls.shift();};
  g.reward(['spiderHuge','wolf','skeleton','orc'].map(key=>({key,name:key,xp:1})));
  assert.equal(rolls.length,0);
  assert.equal(g.s.bag.gp,gold+14);
  for(const key of ['silk','hide','bone'])assert.equal(g.s.bag[key],1);
  listeners.keydown({key:'j',preventDefault(){}});
  const journal=elements.modal.innerHTML;
  for(const line of ['spiderHuge falls · +1 XP · +2 gold · +1 silk',
    'wolf falls · +1 XP · +5 gold · +1 hide',
    'skeleton falls · +1 XP · +1 gold · +1 bone',
    'orc falls · +1 XP · +6 gold']){
    assert.equal(journal.split('<p>'+line+'</p>').length,2,line);
  }
});
