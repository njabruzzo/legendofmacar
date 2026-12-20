'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function atNoz({coarse=false,returning=false,missing=false}={}){
  const {game:g,listeners,elements:{modal}}=await boot({coarse});
  const tap=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  const key=key=>listeners.keydown({key,preventDefault(){}});
  for(let n=2;n<=(returning?5:2);n++){g.floor.lever=true;g.travel(n);}
  if(returning)g.travel(2);
  const trader=g.items.find(item=>item.act==='noz');
  g.s.ix=trader.ix;
  g.floor.cleared.push(trader.ix);
  g.floor.foes[trader.ix]=[];
  Object.assign(g.p,{x:trader.x,y:trader.y+1.3,yaw:0});
  const bag=g.s.bag;
  bag.gp=100;
  if(missing)bag.ironstone=bag.timber=0;
  tap('use');
  assert.equal(modal.className,'shop');
  return {g,modal,tap,key,bag};
}

for(const coarse of [false,true]){
  test('Buy one ore and open Field crafting at Noz, touch='+coarse,async()=>{
    const {g,modal,tap,key,bag}=await atNoz({coarse});
    assert.match(modal.innerHTML,/Star-Peen Hammer/);
    tap('trade','starmetal');
    tap('trade','starmetal');
    assert.equal(modal.className,'shop');
    assert.deepEqual([bag.gp,bag.starmetal],[75,1]);
    assert.match(modal.innerHTML,/Ready to craft/);
    assert.match(modal.innerHTML,/data-cmd="forge" data-arg="shop"[^>]*>Field crafting/);
    const bought={...bag};
    if(coarse)tap('forge','shop');else key('k');
    assert.equal(modal.className,'forge');
    tap('trade','potion');
    assert.deepEqual({...bag},bought);
    tap('craft','star_hammer');
    assert.equal(g.s.weapon,'star_hammer');
    assert.deepEqual([bag.gp,bag.starmetal,bag.ironstone,bag.timber],[75,0,0,0]);
    tap('close');
    tap('forge','shop');
    assert(!modal.open,'A delayed shop shortcut must not reopen crafting');
  });
}

test('Noz distinguishes enough ore from a complete recipe',async()=>{
  const {modal,tap,bag}=await atNoz({missing:true});
  tap('trade','starmetal');
  assert.match(modal.innerHTML,/Need 2 ironstone, 1 timber/);
  assert.doesNotMatch(modal.innerHTML,/Ready to craft/);
  tap('forge','shop');
  assert.equal(modal.className,'forge');
  assert.match(modal.innerHTML,/data-arg="star_hammer"[^>]*disabled/);
  assert.deepEqual([bag.gp,bag.starmetal],[75,1]);
});

test('Noz warns about a weaker hammer before spending gold on a return from V',async()=>{
  const {g,bag,modal}=await atNoz({returning:true});
  assert.equal(g.s.weapon,'rune');
  assert.match(modal.innerHTML,/Star-Peen Hammer/);
  assert.match(modal.innerHTML,/Weaker than Rune Hammer/);
  assert.deepEqual([bag.gp,bag.starmetal],[100,0]);
});
