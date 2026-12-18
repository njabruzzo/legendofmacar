'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const guarding of [false,true]){
  test('Strike explains stamina shortfall, guarding='+guarding+', touch='+coarse,async()=>{
    const {game:g,listeners,elements,frame}=await boot({coarse});
    const press=(cmd,id)=>{
      const target={closest:()=>({dataset:{cmd}})};
      if(coarse)listeners.pointerdown({target,pointerId:id,pointerType:'touch',button:0,isPrimary:!guarding||id===2});
      else listeners.keydown({key:String(id),code:'Digit'+id,preventDefault(){}});
    };
    const release=()=>{
      if(coarse)listeners.pointerup({type:'pointerup',pointerId:1,pointerType:'touch'});
      else listeners.keyup({key:'1',code:'Digit1'});
    };
    frame();
    if(guarding){press('guard',2);frame(50);}
    g.p.stamina=8.9;
    press('attack',1);
    assert.match(elements.notice.innerHTML,/Strike requires 9 stamina/);
    assert.equal(elements.notice.innerHTML.includes('Release Block'),guarding);
    assert.equal(g.p.stamina,8.9);
    assert.equal(g.timers.swing,0);
    release();
    g.p.stamina=9;
    press('attack',1);
    assert.equal(g.p.stamina,0);
    assert.ok(g.timers.swing>0);
  });
}
