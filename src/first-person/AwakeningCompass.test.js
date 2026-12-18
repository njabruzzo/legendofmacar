'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [true,false])for(const pinned of [true,false]){
  test('Pordum’s directions follow the active compass, touch='+coarse+', pinned='+pinned,async()=>{
    const {game:g,frame,listeners,elements}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    if(pinned)g.command('pin',1);
    frame();
    click('use');
    for(let i=0;i<34&&!elements.modal.open;i++)frame();
    assert(elements.modal.open);
    click('ring','kin');
    assert.equal(g.s.flags.ring,'kin');
    assert.match(elements.hint.innerHTML,/Split stone unlocked/);
    if(pinned){
      assert.match(elements.hint.innerHTML,/map pin/);
      assert.doesNotMatch(elements.hint.innerHTML,/Fendur/);
      assert.equal(g.floor.pin,1);
      g.command('pin',1);
      frame(80);
    }
    assert.equal(g.guide.name,'Fendur');
    assert.match(elements.hint.innerHTML,/compass diamond to Fendur/);
    assert.doesNotMatch(elements.hint.innerHTML,/map pin/);
  });
}
