'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [true,false])test('The last wight guards the altar across reload, touch='+coarse,async()=>{
  const {game:seed}=await boot({coarse});
  for(let i=2;i<=10;i++){seed.floor.lever=true;seed.travel(i);}
  const king=seed.mobs.find(m=>m.boss);
  seed.s.ix=king.ix;
  seed.s.found.push('holy_hammer','holy_anvil');
  seed.alert(king.ix);
  king.hp=0;
  seed.cleanup();
  const bytes=JSON.stringify(seed.s);
  const {game:g,listeners,elements}=await boot({coarse,localStorage:{
    getItem:key=>key==='legendofmacar.underworld.book1.v2'?bytes:null,setItem(){}
  }});
  assert.equal(g.floor.boss,true);
  assert.ok(g.interactionGuarded('ritual',king.ix));
  assert.equal(g.objective()[1],'Clear the throne room');
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
  click('journal');
  assert.match(elements.modal.innerHTML,/Grond’s altar<\/span><strong>Guarded/);
  click('close');
  for(const foe of g.floor.foes[king.ix])foe.hp=0;
  g.cleanup();
  assert.equal(g.objective()[1],'Prepare the altar with both holy relics');
  const altar=g.items.find(a=>a.act==='ritual');
  g.s.ix=altar.ix;
  Object.assign(g.p,{x:altar.x,y:altar.y+1.2,yaw:0});
  click('use');
  assert.ok(g.s.flags.set);
});
