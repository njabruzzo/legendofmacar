'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

async function visit(coarse,bronze=false){
  const {game:g,listeners,frame,elements:{modal}}=await boot({coarse});
  g.floor.lever=true;
  g.travel(2);
  const noz=g.items.find(o=>o.act==='noz');
  for(const m of g.mobs)if(m.ix===noz.ix)m.hp=0;
  g.cleanup();
  g.s.ix=noz.ix;
  if(bronze)g.s.flags.bronze=true;
  Object.assign(g.p,{x:noz.x,y:noz.y+1.3,yaw:0,pitch:0});
  frame(100);
  const click=(cmd,arg='',isConnected=true,pointer=null)=>listeners.click({
    detail:coarse||pointer?1:0,...pointer,target:{closest:()=>({dataset:{cmd,arg},isConnected})}
  });
  const arg='room-2-'+noz.ix;
  assert.equal(g.nearby().act,'noz');
  click('use');
  assert.match(modal.innerHTML,/Noz the trader/);
  assert.match(modal.innerHTML,/data-cmd="forge" data-arg="shop"/);
  return {g,modal,click,arg};
}

for(const coarse of [false,true]){
  test('Noz offers a return after brewing without spending twice, touch='+coarse,async()=>{
    const {g,modal,click,arg}=await visit(coarse);
    const offer=new RegExp('data-cmd="backNoz" data-arg="'+arg+'"');
    click('forge','shop');
    assert.match(modal.innerHTML,offer);
    const count=g.s.bag.potion;
    click('craft','healing_potion');
    assert.equal(g.s.bag.potion,count+1);
    assert.match(modal.innerHTML,offer);
    const bag={...g.s.bag};
    click('backNoz',arg);
    assert(modal.open);
    assert.match(modal.innerHTML,/Noz the trader/);
    assert.match(modal.innerHTML,/data-cmd="trade"/);
    click('backNoz',arg);
    assert(modal.open);
    assert.match(modal.innerHTML,/Noz the trader/);
    assert.deepEqual({...g.s.bag},bag);
  });

  test('Only fresh crafting and trade controls spend supplies, touch='+coarse,async()=>{
    const {g,modal,click,arg}=await visit(coarse);
    click('forge','shop');
    click('backNoz',arg);
    click('forge','shop');
    const bag={...g.s.bag};
    click('craft','healing_potion',false);
    assert.deepEqual({...g.s.bag},bag);
    click('craft','healing_potion');
    assert.equal(g.s.bag.potion,bag.potion+1);
    click('backNoz',arg);
    assert.match(modal.innerHTML,/data-cmd="trade" data-arg="potion"/);
    const brewed={...g.s.bag};
    click('trade','potion',false);
    assert.deepEqual({...g.s.bag},brewed);
    click('trade','potion');
    assert.deepEqual({...g.s.bag},{...brewed,gp:brewed.gp-10,potion:brewed.potion+1});
    assert(modal.open);
  });

  test('The tooth receipt lasts through brewing but ends with the visit, touch='+coarse,async()=>{
    const {g,modal,click,arg}=await visit(coarse,true);
    const gold=g.s.bag.gp,potions=g.s.bag.potion;
    const receipt=/role="status">Bronze tooth sold · \+50 gold/;
    assert.match(modal.innerHTML,/data-cmd="trade" data-arg="bronze"/);
    click('trade','bronze');
    assert.equal(g.s.flags.bronze,false);
    assert.equal(g.s.bag.gp,gold+50);
    assert.match(modal.innerHTML,receipt);
    click('forge','shop');
    click('craft','healing_potion');
    assert.equal(g.s.bag.potion,potions+1);
    click('backNoz',arg);
    assert.match(modal.innerHTML,receipt);
    assert.doesNotMatch(modal.innerHTML,/data-arg="bronze"/);
    click('trade','bronze',false);
    assert.equal(g.s.bag.gp,gold+50);
    assert.match(modal.innerHTML,receipt);
    click('close');
    click('use');
    assert.match(modal.innerHTML,/Noz the trader/);
    assert.doesNotMatch(modal.innerHTML,/Bronze tooth sold|data-arg="bronze"/);
    assert.equal(g.s.bag.gp,gold+50);
  });

  for(const drink of ['potion','ale'])test('A detached '+drink+' cannot spend from a reopened Pack, touch='+coarse,async()=>{
    const {g,modal,click}=await visit(coarse);
    click('close');
    const hero=g.s.party[0];
    hero.hp=hero.max-18;
    const hp=hero.hp,count=g.s.bag[drink];
    click('pack');
    assert.match(modal.innerHTML,new RegExp('data-cmd="'+drink+'" data-arg="pack"'));
    click('close');
    click('pack');
    click(drink,'pack',false);
    assert(modal.open);
    assert.equal(hero.hp,hp);
    assert.equal(g.s.bag[drink],count);
    click(drink,'pack');
    assert(hero.hp>hp);
    assert.equal(g.s.bag[drink],count-1);
  });

  test('A quick repeat across Noz and crafting cannot spend supplies, touch='+coarse,async()=>{
    const {g,modal,click,arg}=await visit(coarse);
    const tap=(cmd,value,timeStamp,clientX=150)=>click(cmd,value,true,{
      timeStamp,clientX,clientY:210,pointerType:coarse?'touch':'mouse'
    });
    const bag={...g.s.bag};
    tap('forge','shop',1000);
    assert.match(modal.innerHTML,/data-cmd="craft"/);
    click('craft','healing_potion',false);
    tap('craft','healing_potion',1100);
    assert.deepEqual({...g.s.bag},bag);
    tap('craft','healing_potion',1200);
    assert.equal(g.s.bag.potion,bag.potion+1);
    const brewed={...g.s.bag};
    tap('backNoz',arg,2000);
    assert.match(modal.innerHTML,/Noz the trader/);
    tap('trade','potion',2100);
    assert.deepEqual({...g.s.bag},brewed);
    tap('trade','potion',2200);
    assert.deepEqual({...g.s.bag},{...brewed,gp:brewed.gp-10,potion:brewed.potion+1});
  });

  test('A quick tap farther away can still brew, touch='+coarse,async()=>{
    const {g,click}=await visit(coarse);
    const pointer={timeStamp:1000,clientX:150,clientY:210,pointerType:coarse?'touch':'mouse'};
    const count=g.s.bag.potion;
    click('forge','shop',true,pointer);
    click('craft','healing_potion',true,{...pointer,timeStamp:1100,clientX:210});
    assert.equal(g.s.bag.potion,count+1);
  });

  test('Standalone crafting at Camp has no shop return, touch='+coarse,async()=>{
    const {modal,click,arg}=await visit(coarse);
    click('close');
    click('forge');
    assert.match(modal.innerHTML,/data-cmd="craft"/);
    assert.doesNotMatch(modal.innerHTML,/data-cmd="backNoz"/);
    click('backNoz',arg);
    assert(modal.open);
    assert.match(modal.innerHTML,/data-cmd="craft"/);
  });

  test('Stale or unsafe returns leave crafting open, touch='+coarse,async()=>{
    const {g,modal,click,arg}=await visit(coarse);
    click('forge','shop');
    const bag={...g.s.bag};
    function blocked(token,connected=true){
      click('backNoz',token,connected);
      assert(modal.open);
      assert.match(modal.innerHTML,/data-cmd="craft"/);
      assert.deepEqual({...g.s.bag},bag);
    }
    blocked('room-1-'+g.s.ix);
    blocked(arg,false);
    g.s.combat=true;
    blocked(arg);
    g.s.combat=null;
    const y=g.p.y;
    g.p.y+=3;
    assert.notEqual(g.nearby()?.act,'noz');
    blocked(arg);
    g.p.y=y;
    g.s.ix=g.room.exits[0];
    blocked(arg);
  });
}

test('A native double click on Field crafting cannot brew a potion',async()=>{
  const {g,click}=await visit(false);
  const bag={...g.s.bag};
  const point={clientX:210,clientY:280,pointerType:'mouse'};
  click('forge','shop',true,{...point,detail:1,timeStamp:1000});
  click('craft','healing_potion',true,{...point,detail:2,timeStamp:1320});
  assert.deepEqual({...g.s.bag},bag);
  click('craft','healing_potion',true,{...point,detail:1,timeStamp:1600});
  assert.equal(g.s.bag.potion,bag.potion+1);
});

test('Counted mouse double clicks across Field crafting retain the 500 ms guard',async()=>{
  const {g,click}=await visit(false);
  const point={clientX:210,clientY:280,pointerType:'mouse'};
  const before={...g.s.bag};
  click('forge','shop',true,{...point,detail:1,timeStamp:1000});
  click('craft','healing_potion',true,{...point,detail:2,timeStamp:1500});
  assert.deepEqual({...g.s.bag},before);
});
