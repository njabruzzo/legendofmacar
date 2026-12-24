'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const tools of [false,true]){
  test('Search from outside '+(tools?'tool':'barrel')+' reach, touch='+coarse,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse});
    if(tools){
      g.s.ix=g.rooms.findIndex(r=>r.id==='burial');
      const {x,y}=g.area.tools;
      Object.assign(g.p,{x:x-2.41,y,yaw:Math.PI/2});
    }else{
      const {x,y}=g.area.props.find(o=>o.name==='Barrel'&&o.h<1);
      Object.assign(g.p,{x,y:y+2.55,yaw:0,pitch:-.4});
    }
    const click=(cmd,arg)=>listeners.click({detail:1,target:{closest:()=>({dataset:{cmd,arg}})}});
    const shortcut=coarse?/Menu → Search room/:/press F/;
    frame(100);
    assert.equal(g.nearby(),null);
    assert.match(elements.hint.innerHTML,shortcut);
    assert.doesNotMatch(elements.prompt.innerHTML,/data-cmd="use"/);
    const {x,y}=g.p;
    const gold=g.s.bag.gp;
    g.roll=()=>20;
    if(coarse){
      click('menu');
      assert.match(elements.modal.innerHTML,/Search room/);
      click('search','room-1-'+g.s.ix);
    }else listeners.keydown({key:'f',preventDefault(){}});
    frame(100);
    assert.deepEqual([g.p.x,g.p.y],[x,y]);
    assert.equal(g.s.bag.gp,gold+6);
    assert.doesNotMatch(elements.hint.innerHTML,shortcut);
    g.command('search');
    assert.equal(g.s.bag.gp,gold+6);
    assert.equal(g.allies,0);
  });
}
