'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Both barrels show the shared search result only in reach and in view, touch='+coarse,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    const barrels=g.area.props.filter(prop=>prop.name==='Barrel');
    assert.equal(barrels.length,2);
    const face=barrel=>{
      Object.assign(g.p,{x:barrel.x-1.5,y:barrel.y,yaw:Math.PI/2});
      frame(100);
    };
    face(barrels[0]);
    assert.match(elements.prompt.innerHTML,/Search supplies/);
    g.command('use');
    for(const barrel of barrels){
      face(barrel);
      assert.equal(elements.prompt.innerHTML,'');
      assert.equal(elements.hint.innerHTML,'Supplies already searched');
      g.p.yaw+=Math.PI;
      frame(100);
      assert.doesNotMatch(elements.hint.innerHTML,/already searched/);
    }
  });
}