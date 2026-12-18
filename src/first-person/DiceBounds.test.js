'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Game}=require('./Adventure');
let rolls=0;
const dice=value=>Game.prototype.dice.call({roll:sides=>{
  assert(++rolls<=6,'Unexpected dice loop from saved damage');
  return sides;
}},value);
for(const value of ['999999999d6','1d0','8'.repeat(400)+'d6','1d8+'+'9'.repeat(400),{toString:null},Infinity]){
  assert.equal(dice(value),1);
}
assert.equal(rolls,0);
assert.equal(dice('6d4'),24);
rolls=0;
assert.equal(dice('2D8+2'),18);
assert.equal(dice('1d8-1'),7);
assert.equal(dice('4'),4);
assert.equal(rolls,3);
