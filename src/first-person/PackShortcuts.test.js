'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const packKey of ['i','p']){
  test('Switch pack and crafting with '+packKey+' and K without resuming play',async()=>{
    const {game:g,listeners,elements:{modal},frame}=await boot();
    const key=(key,repeat=false)=>listeners.keydown({key,repeat,preventDefault(){}});
    const before=JSON.stringify(g.s.bag);
    key(packKey);
    const time=g.time;
    key('k');
    assert.equal(modal.className,'forge');
    key('k',true);
    key('Tab');
    assert.ok(modal.open);
    assert.equal(modal.className,'forge');
    frame(90);
    key(packKey);
    assert.equal(modal.className,'pack');
    assert.equal(g.time,time);
    assert.equal(JSON.stringify(g.s.bag),before);
    g.s.combat={round:1};
    key('k');
    assert.equal(modal.className,'pack');
    key(packKey);
    assert.equal(modal.open,false);
  });
}
