'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

const invalid=[NaN,Infinity,-Infinity,-.016,-1,undefined,null,'0.02',{}];
for(const dt of invalid){
  const g=new Expedition(book);
  const snapshot=()=>JSON.stringify({s:g.s,p:g.p,timers:g.timers,time:g.time,
    fx:g.fx,message:g.message});
  const before=snapshot();
  g.tick(dt,{forward:1,turn:1,attack:true});
  assert.equal(snapshot(),before,'bad elapsed time must not change the simulation');
}
// Valid zero and positive steps still reach the contact scheduler unchanged.
for(const dt of [0,.001,.016,.02,.1]){
  const calls=[],input={forward:1};
  const g={s:{},stepToContact:(...args)=>calls.push(args)};
  Expedition.prototype.tick.call(g,dt,input);
  assert.deepEqual(calls,[[dt,input,true]]);
}
console.log('Invalid simulation clock rejected; zero and positive time preserved');
