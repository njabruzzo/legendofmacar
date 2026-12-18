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

test('Resource updates retain action buttons and toggle potion availability',async()=>{
  const {game,elements,frame}=await boot();
  frame();
  const rune={},cast={},count={},potion={querySelector:()=>count};
  const actions=elements.actions;
  actions.querySelector=selector=>selector.includes('power')?(selector.endsWith(' b')?rune:cast):potion;
  Object.defineProperty(actions,'innerHTML',{set:()=>assert.fail('Replaced the action buttons')});
  for(const amount of [0,1,2]){
    game.s.focus=game.s.bag.potion=amount;
    frame();frame();
    assert.equal(Number(rune.textContent),amount);
    assert.equal(Number(count.textContent),amount);
    assert.equal(potion.disabled,!amount);
    assert.equal(cast.ariaDescription,amount+' of 3 runes');
    assert.equal(potion.ariaDescription,amount+(amount===1?' healing potion':' healing potions'));
  }
});
