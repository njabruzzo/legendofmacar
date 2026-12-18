'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const [yaw,stale,heading,label] of [
  [Math.PI/2,{toString:null},1,'East'],[-Math.PI/2,1,3,'West'],
  [Math.PI,undefined,2,'South'],[0,999,0,'North']
]){
  test('Map shows '+label+' immediately after load before movement',async()=>{
    const {game}=await boot();
    game.s.dir=stale;
    game.p.yaw=yaw;
    const data=new Map([[id,JSON.stringify(game.s)]]);
    const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
    h.listeners.keydown({key:'m',preventDefault(){}});
    assert.ok(h.elements.modal.innerHTML.includes('<p class="sub">'+label+' &nbsp;'));
    assert.equal(h.game.p.yaw,yaw);
    h.listeners.pagehide({});
    assert.equal(JSON.parse(data.get(id)).dir,heading);
  });
}
