'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const exit of [false,true])for(const mode of ['throw','reject','legacy']){
  test('Fullscreen '+(exit?'exit':'entry')+' handles '+mode,async()=>{
    const {document,elements,listeners}=await boot();
    const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    let calls=0;
    function toggle(){
      calls++;
      if(mode==='throw')throw Error('blocked');
      if(mode==='reject')return Promise.reject(Error('denied'));
    }
    if(exit){
      document.fullscreenElement=elements.game;
      document.exitFullscreen=toggle;
    }else elements.game.requestFullscreen=toggle;
    click('menu');
    click('full');
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(calls,1);
    assert.equal(elements.modal.open,false);
    if(mode!=='legacy')assert.match(elements.notice.innerHTML,/fullscreen control/);
    click('menu');
    assert.ok(elements.modal.open);
  });
}
