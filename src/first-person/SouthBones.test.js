'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('South Huge · inspect bones twice beside a live plate on '+(coarse?'touch':'keyboard'),async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse,audio:{innerWidth:844,innerHeight:390}});
    for(const n of [2,3]){g.floor.lever=true;g.travel(n);}
    g.s.ix=8;
    const pile=g.area.props.find(o=>o.name==='Bones'),plate=g.area.trap;
    Object.assign(g.p,{x:63.42,y:20.38,pitch:-.45});
    const face=o=>Math.atan2(o.x-g.p.x,g.p.y-o.y);
    g.p.yaw=face(pile);
    assert(g.world.free(g.p.x,g.p.y,.32));
    assert(g.hostile(g.room));
    assert.equal(g.nearby()?.act,'trap');
    g.passUnseen(8);
    g.p.yaw+=.16;
    assert.equal(g.nearby()?.act,'trap');
    g.p.yaw=face(pile);
    frame(100);
    const hp=g.s.party[0].hp;
    g.roll=()=>1;
    function use(){
      if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
      else listeners.keydown({key:'e',preventDefault(){}});
      frame(120);
    }
    for(let i=0;i<2;i++){
      assert.match(elements.prompt.innerHTML,/Examine bones/);
      use();
      assert(elements.modal.open);
      assert.equal(elements.modal.className,'remains');
      if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'close'}})},detail:1});
      else listeners.keydown({key:'e',preventDefault(){}});
      frame(120);
      assert(!elements.modal.open);
      assert(!g.floor.traps[8]);
      assert.equal(g.s.party[0].hp,hp);
    }
    g.p.yaw=face(plate);
    frame(100);
    assert.match(elements.prompt.innerHTML,/Disarm/);
    use();
    assert(g.floor.traps[8]);
    assert(g.s.party[0].hp<hp);
  });
}
