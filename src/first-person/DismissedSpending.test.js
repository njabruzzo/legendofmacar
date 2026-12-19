'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Closing the forge protects ingredients, touch='+coarse,async()=>{
    const {game:g,listeners}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    const bag=g.s.bag;
    bag.barley=bag.resin=1;
    const before=bag.potion;
    click('forge');
    click('close');
    click('craft','healing_potion');
    assert.equal(bag.potion,before);
    assert.equal(bag.barley+bag.resin,2);
    click('forge');
    click('craft','healing_potion');
    assert.equal(bag.potion,before+1);
  });
  test('Switching character sheets protects talent points, touch='+coarse,async()=>{
    const {game:g,listeners}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    g.s.lv=4;
    g.s.party[1].up=true;
    click('hero','0');
    click('close');
    click('hero','1');
    click('train','might');
    assert.equal(g.points,1);
    click('close');
    click('hero','0');
    click('train','might');
    assert.equal(g.points,0);
    assert.equal(g.s.talents.might,1);
  });
}

for(const coarse of [false,true]){
  test('Trade and equipment require their own menus, touch='+coarse,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    const floor=g.maps.findIndex(rooms=>rooms?.some(r=>r.action==='noz'));
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    const trader=g.items.find(item=>item.act==='noz');
    g.s.ix=trader.ix;
    g.floor.cleared.push(trader.ix);
    // The menu test begins after the actual patrol has been defeated.
    g.floor.foes[trader.ix]=[];
    Object.assign(g.p,{x:trader.x,y:trader.y+1.3,yaw:0});
    g.s.bag.gp=20;
    g.addGear('star_hammer');
    g.s.weapon='iron';
    click('use');
    assert.match(elements.modal.innerHTML,/Noz the trader/);
    click('equip','star_hammer');
    assert.equal(g.s.weapon,'iron');
    const potions=g.s.bag.potion;
    click('trade','potion');
    assert.equal(g.s.bag.potion,potions+1);
    click('close');
    click('pack');
    click('trade','potion');
    assert.equal(g.s.bag.gp,10);
    click('equip','star_hammer');
    assert.equal(g.s.weapon,'star_hammer');
  });
}
