'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const book=require('../campaign/maps/campaign-levels.json');
const {Expedition}=require('./Underworld');
function fresh(){
  let seed=22;
  return new Expedition(book,null,()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296));
}
function capture(input){
  const calls=[];
  Expedition.prototype.tick.call({
    s:{},stepToContact(dt,controls,attack){calls.push({dt,controls,attack});}
  },.02,input);
  assert.equal(calls.length,1);
  return calls[0].controls;
}
function snapshot(input){
  const g=fresh();
  g.tick(.02,input);
  return {state:g.s,player:g.p,timers:g.timers,fx:g.fx,message:g.message,guarding:g.guarding};
}
// One invalid axis must not erase valid movement or button samples.
for(const axis of ['side','forward','turn','tilt']){
  for(const value of [Number.MAX_VALUE,-Number.MAX_VALUE,3,-3,Infinity,-Infinity,NaN,'1']){
    const input=Object.freeze({side:.25,forward:1,turn:-.5,tilt:.5,block:true,[axis]:value});
    const expected={...input,[axis]:0};
    assert.deepEqual(capture(input),expected,axis+' invalid sample');
    assert.deepEqual(snapshot(input),snapshot(expected),axis+' simulation');
    assert(Object.is(input[axis],value),'caller input mutated');
  }
}
// Preserve diagonal input, keyboard plus stick and split-sample rounding.
for(const side of [-2,-1,-.25,0,.25,1,2,2+1e-12]){
  for(const forward of [-2,-1,0,1,2]){
    const input=Object.freeze({side,forward,turn:1,tilt:-1,run:true});
    assert.equal(capture(input),input,'valid sample must not be copied');
  }
}
