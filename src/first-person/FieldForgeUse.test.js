'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const search of [false,true]){
  test((coarse?'Touch':'Keyboard')+' refreshes the Floor IX prompt before '+(search?'searching':'crafting'),async()=>{
    const {game:g,elements,frame,listeners}=await boot({coarse});
    for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=7;
    Object.assign(g.p,{x:1.68,y:30.9,pitch:-.65});
    const forge=g.items.find(o=>o.act==='forge');
    function look(tools,ms){
      const item=tools?g.area.tools:forge;
      g.p.yaw=Math.atan2(item.x-g.p.x,g.p.y-item.y);
      frame(ms);
    }
    function use(){
      if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
      else listeners.keydown({key:'e',preventDefault(){}});
      frame(80);
    }
    look(!search,100);
    const before=elements.prompt.innerHTML;
    assert(before.includes(search?'Visit the forge':'Search tools'));
    look(search,10);
    assert.equal(elements.prompt.innerHTML,before);
    use();
    assert(!elements.modal.open&&!g.floor.searched.includes(7));
    assert(elements.prompt.innerHTML.includes(search?'Search tools':'Visit the forge'));
    use();
    assert.equal(!!elements.modal.open,!search);
    assert.equal(g.floor.searched.includes(7),search);
  });
}
