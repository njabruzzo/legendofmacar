'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Ruby room directions follow the active mechanism, touch='+coarse,async()=>{
  const {game:g,listeners,elements}=await boot({coarse});
  const door=g.items.find(item=>item.act==='door');
  g.s.ix=door.ix;
  g.floor.visited.push(door.ix);
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
  function check(act,label,yaw,turn,distance=1.6,metres=2){
    const item=g.items.find(o=>o.ix===door.ix&&o.act===act);
    Object.assign(g.p,{x:item.x,y:item.y+distance,yaw});
    click('map');
    assert.ok(elements.modal.innerHTML.includes(label+' · '+metres+' m north · '+turn),label);
    click('close');
    assert.equal(g.s.n,1);
  }
  check('door','Touch the ruby',Math.PI/2,'left');
  check('door','Touch the ruby',Math.PI/2,'left',1,1);
  check('door','Touch the ruby',Math.PI/2,'left',1.001,2);
  check('door','Touch the ruby',Math.PI/2,'left',2,2);
  assert.ok(!g.s.combat);
  const previous=g.floor.foes[door.ix];
  g.floor.foes[door.ix]=[{guard:true,hp:1}];
  click('map');
  assert.match(elements.modal.innerHTML,/Defeat the guard/);
  assert.doesNotMatch(elements.modal.innerHTML,/Defeat the guard · 2 m/);
  click('close');
  g.floor.foes[door.ix]=previous;
  g.floor.guard=true;
  g.refresh();
  check('lever','Throw lever',-Math.PI/2,'right');
  assert.ok(!g.floor.lever);
  g.floor.lever=true;
  g.refresh();
  check('lift','Ruby lift · Descend',Math.PI/2,'left');
});
