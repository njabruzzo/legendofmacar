'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Excavation progress follows the use button through reload, touch='+coarse,async()=>{
    const saves=new Map();
    const localStorage={getItem:key=>saves.get(key)??null,setItem:(key,value)=>saves.set(key,value)};
    let h=await boot({coarse,localStorage});
    const g=h.game,site=g.items.find(item=>item.act==='dig'),room=g.world.areas[site.ix];
    g.s.ix=site.ix;
    Object.assign(g.p,{x:room.x,y:room.y,yaw:Math.atan2(site.x-room.x,room.y-site.y)});
    const gold=g.s.bag.gp;
    for(let step=1;step<=3;step++){
      h.frame(100);
      const {elements,listeners,game}=h;
      const html=elements.prompt.innerHTML;
      assert.equal(html.match(/data-cmd="use"/g)?.length,1);
      assert(html.includes('aria-label="'+game.nearby().label+', dig '+step+' of 3"'));
      assert(html.includes('</kbd>'+game.nearby().label+' · '+step+'/3'));
      assert.equal(elements.hint.innerHTML,'');
      if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:0});
      else listeners.keydown({key:'e',preventDefault(){}});
      h=await boot({coarse,localStorage});
    }
    h.frame(100);
    assert.equal(h.game.s.bag.gp,gold+6);
    assert.equal(h.elements.prompt.innerHTML,'');
  });
}
