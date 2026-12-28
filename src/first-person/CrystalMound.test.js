'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('A sounded crystal guides the West Rats dig until payout, touch='+coarse,async()=>{
  const {game:g,listeners,frame,elements:{modal}}=await boot({coarse});
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:coarse?1:0});
  function map(){
    click('map');
    assert(modal.open);
    const html=modal.innerHTML;
    click('close');
    return html;
  }
  g.floor.lever=true;
  g.travel(2);
  const arrival=g.s.ix;
  const room=g.rooms.find(r=>r.name==='West Rats');
  for(const m of g.mobs)if(m.ix===room.ix)m.hp=0;
  g.cleanup();
  g.s.ix=room.ix;
  g.floor.visited.push(room.ix);
  g.refresh();
  const dig=g.items.find(o=>o.act==='dig'&&o.ix===room.ix);
  assert.equal(dig.stage,0);
  Object.assign(g.p,{x:-2.67,y:63.3,yaw:-Math.PI/2,pitch:-.42});
  frame(100);
  assert.equal(g.nearby()?.act,'stone');
  const mound=/West Rats · (?:Dig|Clear rubble|Unearth cache)/;
  assert.doesNotMatch(map(),mound);
  const {gp,ironstone}=g.s.bag;
  click('use');
  assert.match(modal.innerHTML,/hollow knock/);
  click('close');
  assert(map().includes('West Rats · '+dig.label+' · 0/3 · 5 m southeast · behind left'));
  // Even a surveyed room must not expose the untouched mound from elsewhere.
  g.s.ix=arrival;
  assert.doesNotMatch(map(),mound);
  g.s.ix=room.ix;
  Object.assign(g.p,{x:dig.x,y:dig.y+1.4,yaw:0,pitch:-.62});
  for(let stage=1;stage<=3;stage++){
    frame(100);
    assert.equal(g.nearby()?.act,'dig');
    click('use');
    assert.equal(g.floor.dig,stage);
    const html=map();
    if(stage<3){
      const label=stage===1?'Clear rubble':'Unearth cache';
      assert(html.includes('West Rats · '+label+' · '+stage+'/3 · 2 m north · ahead'));
    }else assert.doesNotMatch(html,mound);
    assert.equal(g.s.bag.gp,gp+(stage===3?7:0));
    assert.equal(g.s.bag.ironstone,ironstone+(stage===3?1:0));
    assert(!g.floor.searched.includes(room.ix));
  }
});
