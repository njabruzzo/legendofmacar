'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const open of [false,true]){
  test('Map locates the stair after room entry, open='+open+', touch='+coarse,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    g.floor.lever=open;
    const stair=g.items.find(o=>o.act==='stair');
    g.floor.visited.push(stair.ix);
    g.s.ix=stair.ix;
    Object.assign(g.p,{x:stair.x,y:stair.y+1.9,yaw:Math.PI/2});
    listeners.keydown({key:'m',code:'KeyM',preventDefault(){}});
    const status=open?'Stair · Descend':'Stair sealed · Throw the ruby lever';
    assert.ok(elements.modal.innerHTML.includes(status+' · 2 m north · left'));
  });
}
