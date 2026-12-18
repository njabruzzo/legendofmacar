'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {scenarioFactory}=require('../../tools/gauntlet');

for(const seed of [219,1,0,0xffffffff]){
  test('Each scene starts a matched random stream: '+seed,()=>{
    const make=rng=>[rng(),rng(),rng()];
    const a=scenarioFactory(make,seed), b=scenarioFactory(make,seed);
    const first=a.fresh();
    assert.deepEqual(first,b.fresh());
    for(let i=0;i<37;i++)a.random();
    for(let i=0;i<9;i++)b.random();
    assert.deepEqual(a.fresh(),first);
    assert.deepEqual(b.fresh(),first);
    assert.notEqual(a.random(),first[0]);
  });
}
