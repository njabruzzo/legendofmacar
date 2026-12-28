'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const choice of ['wear','break']){
  test('Chapel warns before both crown choices and remembers '+choice+' after reopening',async()=>{
    const data=new Map();
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const {game:g,elements:{modal},frame,listeners}=await boot({coarse:true,localStorage});
    const click=(cmd,arg)=>listeners.click({detail:1,target:{closest:()=>({dataset:{cmd,arg}})}});
    const crown=g.items.find(o=>o.act==='crown');
    g.s.ix=crown.ix;
    g.alert(crown.ix);
    for(const foe of g.mobs)foe.hp=0;
    g.cleanup();
    const x=33.211,y=-1.282;
    Object.assign(g.p,{x,y,pitch:-.23,yaw:Math.atan2(crown.x-x,y-crown.y)});
    frame(100);
    const xp=g.s.xp;
    function examine(){
      assert.equal(g.nearby()?.act,'crown');
      click('use');
      assert(modal.open&&modal.className==='crown');
      const markup=modal.innerHTML;
      assert.match(markup,/data-cmd="close"/);
      const warning=markup.indexOf('This choice lasts for the rest of the expedition.');
      assert(warning>=0,'Explain permanence before choosing the crown');
      for(const action of ['wear','break']){
        assert(markup.indexOf('data-arg="'+action+'"')>warning);
      }
    }
    examine();
    click('close');
    assert(!modal.open);
    assert.equal(g.s.flags.crownChoice,undefined);
    assert.equal(g.s.xp,xp);
    examine();
    click('chooseCrown',choice);
    assert(!modal.open);
    const {game:restored}=await boot({coarse:true,localStorage});
    assert.equal(restored.s.flags.crownChoice,choice);
    assert.equal(restored.active(),'tooth');
    assert.equal(restored.s.xp,xp+(choice==='break'?1200:0));
  });
}
