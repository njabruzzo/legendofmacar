'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function atNoz(coarse){
  const {game:g,listeners,elements}=await boot({coarse});
  const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  const floor=g.maps.findIndex(rooms=>rooms?.some(r=>r.action==='noz'));
  for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
  const trader=g.items.find(item=>item.act==='noz');
  g.s.ix=trader.ix;
  g.floor.cleared.push(trader.ix);
  g.floor.foes[trader.ix]=[];
  Object.assign(g.p,{x:trader.x,y:trader.y+1.3,yaw:0});
  return {g,click,elements};
}

for(const coarse of [false,true])test('Noz shows purchases, remaining gold and affordability, touch='+coarse,async()=>{
  const {g,click,elements}=await atNoz(coarse);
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

for(const stock of ['purchase','found','unequipped'])test('Noz refuses surplus starmetal after '+stock,async()=>{
  const {g,click,elements}=await atNoz(true);
  const bag=g.s.bag;
  bag.gp=100;
  if(stock==='found')bag.starmetal=3;
  if(stock==='unequipped'){
    g.addGear('star_hammer');
    g.command('equip','iron');
    assert.equal(g.s.weapon,'iron');
  }
  click('use');
  const offer=()=>elements.modal.innerHTML.match(/<button [^>]*data-arg="starmetal"[^>]*>/)[0];
  if(stock==='purchase'){
    assert.doesNotMatch(offer(),/disabled/);
    click('trade','starmetal');
    assert.deepEqual([bag.gp,bag.starmetal],[75,1]);
  }
  const before={...bag};
  assert.match(offer(),/disabled/);
  // A delayed click or direct command must respect the same limit as the shop.
  click('trade','starmetal');
  g.command('trade','starmetal');
  assert.deepEqual({...bag},before);
  click('trade','potion');
  assert.equal(bag.gp,before.gp-10);
  assert.equal(bag.potion,before.potion+1);
});

for(const coarse of [false,true])test('Noz keeps one bronze tooth receipt until the shop closes, touch='+coarse,async()=>{
  const {g,click,elements}=await atNoz(coarse);
  g.s.flags.bronze=true;
  const bag=g.s.bag,gold=bag.gp;
  const shop=()=>elements.modal.innerHTML;
  const receipt='Bronze tooth sold · +50 gold';
  const checkReceipt=()=>{
    assert.equal(shop().split(receipt).length-1,1);
    const text=shop().replace(/<button\b[^>]*>[\s\S]*?<\/button>/g,'');
    assert.match(text,/role="status"[^>]*>[^<]*Bronze tooth sold · \+50 gold/);
    assert.doesNotMatch(shop(),/data-arg="bronze"/);
  };
  click('use');
  assert(!shop().includes(receipt));
  click('trade','bronze');
  assert.equal(bag.gp,gold+50);
  checkReceipt();
  click('trade','bronze');
  assert.equal(bag.gp,gold+50);
  checkReceipt();
  click('trade','potion');
  assert.equal(bag.gp,gold+40);
  checkReceipt();
  click('close');
  click('use');
  assert.ok(elements.modal.open);
  assert(!shop().includes(receipt));
  assert.doesNotMatch(shop(),/data-arg="bronze"/);
});
