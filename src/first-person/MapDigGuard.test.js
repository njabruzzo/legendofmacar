'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const stage of [1,2]){
  test('West Rats map keeps dig progress while enemies interrupt, stage '+stage+', touch='+coarse,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    g.floor.lever=true;
    g.travel(2);
    g.s.ix=3;
    g.floor.visited.push(3);
    g.floor.dig=stage;
    g.refresh();
    const mound=g.items.find(item=>item.act==='dig');
    Object.assign(g.p,{x:mound.x,y:mound.y+1.6,yaw:0});
    const map=()=>{
      const key=()=>listeners.keydown({key:'m',preventDefault(){}});
      key();
      const html=elements.modal.innerHTML;
      key();
      return html;
    };
    g.alert(3);
    assert.ok(g.interactionGuarded('dig'));
    const blocked=map();
    assert.ok(blocked.includes('West Rats · Dig '+stage+'/3 · Clear the hall first · 2 m north · ahead'));
    assert.equal(g.floor.dig,stage);
    for(const foe of g.floor.foes[3])foe.hp=0;
    g.cleanup();
    assert.ok(!g.interactionGuarded('dig'));
    const label=stage===1?'Clear rubble':'Unearth cache';
    assert.ok(map().includes('West Rats · '+label+' · '+stage+'/3 · 2 m north · ahead'));
  });
}
