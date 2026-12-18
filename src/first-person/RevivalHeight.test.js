'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const start=source.indexOf('function spiritHeight(');
const height=new Function(source.slice(start,source.indexOf('function render(',start))+'return spiritHeight;')();
for(const floor of [-2,0,3])for(const phase of [0,1,2,3,4,5])for(const quiet of [false,true]){
  const actor={phase};
  const pose=p=>height(floor,actor,1.4*p,quiet,p);
  assert.equal(pose(0),floor+.04);
  const end=height(floor,actor,1.4,quiet);
  assert.equal(pose(1),end);
  assert.ok(Math.abs(end-pose(.999))<.0003,'The last rise frame must meet the party');
  for(const hz of [30,60,120]){
    const before=pose(1-1/(1.4*hz));
    assert.ok(Math.abs(end-before)<.009,'No drop on transfer at '+hz+' Hz');
  }
  if(quiet)assert.equal(end,floor+.13);
}
