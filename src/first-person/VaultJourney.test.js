'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {campaign}=require('./Underworld.test');

test('Recover every vault in one campaign and retain the loot history through victory',()=>{
  const g=campaign(482,null,{allVaults:true});
  assert(g.s.won);
  let total=0;
  for(let n=1;n<=10;n++){
    const floor=g.s.floors[n];
    const looted=Object.keys(floor.vaults).filter(ix=>floor.vaults[ix]);
    assert(looted.length>0,'No vaults recovered on floor '+n);
    for(const ix of looted){
      assert(floor.open[ix]);
      assert(floor.searched.includes(Number(ix)));
    }
    total+=looted.length;
  }
  assert.equal(total,52);
});
