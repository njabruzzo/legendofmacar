'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');

test('The final rite tracks teeth and draws the Holy Hammer after a weapon change',async()=>{
  const {game:g,elements,listeners}=await bootPlay();
  const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:0});
  function use(action){
    const item=g.items.find(i=>i.act===action);
    g.s.ix=item.ix;
    Object.assign(g.p,{x:item.x,y:item.y+1.2,yaw:0});
    assert.equal(g.nearby(),item);
    click('use');
  }
  function inventory(carried,altar){
    click('pack');
    assert.ok(elements.modal.innerHTML.includes('<span>'+carried+' teeth</span>'));
    if(g.s.flags.set)assert.match(elements.modal.innerHTML,/On the altar/);
    click('close');
    click('journal');
    assert.ok(elements.modal.innerHTML.includes('Teeth carried / at altar</span><strong>'+carried+' / '+altar+'</strong>'));
    click('close');
  }
  // Clear the combat encounters and alternate taking and leaving teeth.
  for(let n=1;n<=10;n++){
    for(const m of g.mobs)m.hp=0;
    g.cleanup();
    if(n<=7&&n%2===0)use('tooth');
    if(n===8)use('hammer');
    if(n===9)use('anvil');
    if(n<10){g.floor.lever=true;g.command('travel',n+1);}
  }
  inventory(3,4);
  const history=JSON.stringify([g.s.found,g.s.altar]);
  use('ritual');
  inventory(0,7);
  const xp=g.s.xp;
  for(let i=0;i<7;i++){
    click('pack');
    click('equip','iron');
    click('close');
    assert.equal(g.s.weapon,'iron');
    assert.match(elements.prompt.innerHTML,/Holy Hammer/);
    // The original save format has just the acquisition lists, set flag
    // and strike count. Reload it with the starter weapon still equipped.
    g.s=JSON.parse(JSON.stringify(g.s));
    g.reload();
    assert.equal(g.s.smashes,i);
    use('smash');
    assert.equal(g.s.weapon,'holy_hammer');
    if(i<6)inventory(0,6-i);
  }
  assert(g.s.won);
  assert.equal(g.s.xp,xp+10000);
  assert.equal(JSON.stringify([g.s.found,g.s.altar]),history);
  assert.equal(g.altarTeeth,0);
});
