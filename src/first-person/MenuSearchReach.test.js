'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function fixture(coarse=true){
  const {game:g,listeners,elements:{modal}}=await boot({coarse});
  const click=(cmd,arg,isConnected=true)=>listeners.click({
    target:{closest:()=>({dataset:{cmd,arg},isConnected})},detail:1,
    pointerType:coarse?'touch':'mouse',clientX:218,clientY:173,timeStamp:500
  });
  function menu(){
    click('menu');
    assert.ok(modal.open);
    const buttons=[...modal.innerHTML.matchAll(/<button[^>]*data-cmd="([^"]+)"[^>]*>([^<]+)<\/button>/g)];
    assert.equal(buttons.filter(b=>b[1]==='search').length,1);
    return buttons;
  }
  return {g,modal,click,menu};
}

test('Touch Search room immediately follows Resume',async()=>{
  const {menu}=await fixture();
  const [resume,search]=menu();
  assert.equal(resume[2],'Resume');
  assert.equal(search[1],'search');
  assert.equal(search[2],'Search room');
  assert.match(search[0],/data-arg="room-1-0"/);
  assert.doesNotMatch(search[0],/disabled/);
});

for(const coarse of [false,true]){
  test('A detached Search cannot spend a roll after reopening the same menu, touch='+coarse,async()=>{
    const {g,modal,click,menu}=await fixture(coarse);
    const before={...g.s.bag};
    menu();
    click('close');
    menu();
    click('search','room-1-0',false);
    assert.ok(modal.open);
    assert.deepEqual([...g.floor.searched],[]);
    assert.deepEqual({...g.s.bag},before);
    click('search','room-1-0');
    assert.ok(!modal.open);
    assert.deepEqual([...g.floor.searched],[0]);
  });

  test('Search spends one roll only for the current room, touch='+coarse,async()=>{
    const {g,modal,click,menu}=await fixture(coarse);
    let rolls=0;
    g.roll=()=>{rolls++;return 20;};
    const gold=g.s.bag.gp;
    menu();
    for(const id of ['room-1-1','room-2-0']){
      click('search',id);
      assert.ok(modal.open);
      assert.deepEqual([...g.floor.searched],[]);
    }
    click('close');
    click('search','room-1-0');
    assert.deepEqual([...g.floor.searched],[]);
    assert.equal(rolls,0);
    menu();
    click('search','room-1-0');
    assert.ok(!modal.open);
    assert.deepEqual([...g.floor.searched],[0]);
    assert.equal(g.s.bag.gp,gold+6);
    const paid={...g.s.bag};
    click('search','room-1-0');
    const buttons=menu();
    const spent=buttons.find(b=>b[1]==='search');
    if(coarse)assert.equal(buttons[1],spent);
    assert.equal(spent[2],'Room searched');
    assert.match(spent[0],/disabled/);
    click('search','room-1-0');
    assert.ok(modal.open);
    assert.equal(rolls,1);
    assert.deepEqual({...g.s.bag},paid);
  });

  test('Combat blocks a delayed menu search, touch='+coarse,async()=>{
    const {g,modal,menu,click}=await fixture(coarse);
    const before={...g.s.bag};
    g.s.combat={};
    const buttons=menu();
    const search=buttons.find(b=>b[1]==='search');
    if(coarse)assert.equal(buttons[1],search);
    assert.match(search[0],/disabled/);
    click('search','room-1-0');
    assert.ok(modal.open);
    assert.deepEqual([...g.floor.searched],[]);
    assert.deepEqual({...g.s.bag},before);
  });
}

test('Desktop retains How to play after Resume and Search after the guide',async()=>{
  const {menu}=await fixture(false);
  const buttons=menu();
  assert.equal(buttons[1][1],'help');
  assert.equal(buttons[buttons.findIndex(b=>b[1]==='search')-1][1],'scout');
});

test('Poison relief keeps Make camp and Resume first on touch',async()=>{
  const {g,menu}=await fixture();
  g.timers.poison=5;
  assert.deepEqual(menu().slice(0,2).map(b=>b[2]),['Make camp','Resume']);
});
