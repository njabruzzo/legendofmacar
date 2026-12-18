'use strict';
const assert=require('node:assert/strict');
const {fight}=require('./encounter-matrix');

// Every member of the group must fall, including escorts outside splash range.
for(const [floor,expected] of [[1,6],[2,2],[3,2],[4,3],[9,2]]){
  const result=fight(floor,173,'lore');
  assert.equal(result.result,'clear',JSON.stringify(result));
  assert.equal(result.kills,expected);
  assert.equal(result.shots,0);
  assert(result.xp>0&&result.casts>0&&result.hpLost>=0);
}
assert.deepEqual(fight(9,240,'mixed'),fight(9,240,'mixed'));
// The stone giant grants enough XP to raise current and maximum HP by eight.
assert.equal(fight(7,173,'mixed').hpLost,0);
