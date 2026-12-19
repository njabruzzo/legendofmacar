'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Noz shows purchases, remaining gold and affordability, touch='+coarse,async()=>{
  const {game:g,listeners,elements}=await boot({coarse});
  const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  const floor=g.maps.findIndex(rooms=>rooms?.some(r=>r.action==='noz'));
  for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
  const trader=g.items.find(item=>item.act==='noz');
  g.s.ix=trader.ix;
  g.floor.cleared.push(trader.ix);
  g.floor.foes[trader.ix]=[];
  Object.assign(g.p,{x:trader.x,y:trader.y+1.3,yaw:0});
  const bag=g.s.bag;
  bag.gp=40;
  g.s.flags.bronze=true;
  click('use');
  const row=id=>elements.modal.innerHTML.split('data-cmd="trade" data-arg="'+id+'"')[1].split('</button>')[0];
  for(const [id,cost] of [['potion',10],['rations',5],['starmetal',25]]){
    const count=bag[id],gold=bag.gp;
    assert(row(id).includes(cost+' gold · In pack '+count));
    click('trade',id);
    assert.equal(bag.gp,gold-cost);
    assert.equal(bag[id],count+1);
    assert(row(id).includes('In pack '+bag[id]));
  }
  assert.match(row('potion'),/disabled/);
  click('trade','bronze');
  assert.equal(bag.gp,50);
  assert.doesNotMatch(row('potion'),/disabled/);
  assert.doesNotMatch(elements.modal.innerHTML,/Sell bronze tooth/);
});