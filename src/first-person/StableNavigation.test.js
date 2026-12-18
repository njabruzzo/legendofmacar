'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test((coarse?'Touch':'Keyboard')+' navigation buttons survive rune and potion updates',async()=>{
    const {game,elements,frame}=await boot({coarse});
    frame();
    const {tools,actions}=elements;
    assert.match(tools.innerHTML,/data-cmd="menu"/);
    let writes=0;
    const initial=tools.innerHTML;
    Object.defineProperty(tools,'innerHTML',{get:()=>initial,set:()=>writes++});
    for(const change of [()=>game.s.focus--,()=>game.s.bag.potion--]){
      const before=actions.innerHTML;
      change();
      frame();frame();
      assert.notEqual(actions.innerHTML,before);
    }
    assert.equal(writes,0);
  });
}
