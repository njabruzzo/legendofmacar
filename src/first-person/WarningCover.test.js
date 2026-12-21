'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

test('Trace only incoming bolts that can change the warning',()=>{
  const g=fresh();
  g.mobs=[];
  const bolt=seconds=>({x:g.p.x-.52-5.5*seconds,y:g.p.y,vx:5.5,vy:0,life:3,owner:{}});
  const shots=g.shots=[.3,.6,.2,.1,.4].map(bolt);
  const traced=[];
  g.world.free=()=>true;
  g.world.clear=from=>{traced.push(from);return from!==shots[2];};
  g.timers.shield=.15;
  assert.equal(g.incoming().source,shots[0].owner);
  assert.deepEqual(traced,[shots[0],shots[2]]);
  traced.length=0;
  g.timers.shield=1;
  assert.equal(g.incoming(),null);
  assert.equal(traced.length,0);
});
