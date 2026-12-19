'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const save='legendofmacar.underworld.book1.v2';

function restore(state){
  const raw=JSON.stringify(state);
  return boot({localStorage:{getItem:k=>k===save?raw:null,setItem(){}}});
}
const use=app=>app.listeners.keydown({key:'e',preventDefault(){}});

for(const [floor,act] of [[2,'noz'],...[2,3,4,7,8].map(n=>[n,'dig'])]){
  test('Floor '+floor+' keeps '+act+' guarded until the last patrol member falls',async()=>{
    const {game:seed}=await boot();
    for(let n=2;n<=floor;n++){seed.floor.lever=true;seed.travel(n);}
    const site=seed.items.find(o=>o.act===act);
    const ix=site.ix;
    seed.s.ix=ix;
    Object.assign(seed.p,{x:site.x,y:site.y+1.35,yaw:0});
    seed.floor.cleared.push(ix);
    if(act==='dig')seed.floor.dig=2;
    else seed.s.bag.gp=20;

    const blocked=await restore(seed.s),g=blocked.game;
    assert(!g.s.combat&&g.floor.foes[ix].some(m=>m.hp>0));
    assert.equal(g.nearby()?.act,act);
    const bag={...g.s.bag};
    use(blocked);
    assert.match(g.message,/guarded/);
    assert.match(blocked.elements.hint.innerHTML,/Guarded/);
    assert(!blocked.elements.modal.open);
    if(act==='noz'){
      g.s.flags.bronze=true;
      g.command('trade','bronze');
      assert.equal(g.s.flags.bronze,true);
      g.command('trade','potion');
    }
    assert.deepEqual({...g.s.bag},bag);
    assert.equal(g.floor.dig,seed.floor.dig);
    for(const supply of ['tools','barrel'])assert(!g.interactionGuarded(supply));

    for(const m of g.floor.foes[ix])m.hp=0;
    g.cleanup();
    const ready=await restore(g.s),h=ready.game;
    assert.equal(h.floor.cleared.filter(i=>i===ix).length,1);
    assert.equal(h.nearby()?.act,act);
    const {gp,potion,ironstone}=h.s.bag;
    use(ready);
    if(act==='noz'){
      assert.match(ready.elements.modal.innerHTML,/Noz the trader/);
      ready.listeners.click({target:{closest:()=>({dataset:{cmd:'trade',arg:'potion'}})},detail:1});
      assert.equal(h.s.bag.gp,gp-10);
      assert.equal(h.s.bag.potion,potion+1);
    }else{
      assert.equal(h.floor.dig,3);
      assert.equal(h.s.bag.gp,gp+5+floor);
      assert.equal(h.s.bag.ironstone,ironstone+1);
      const {game:again}=await restore(h.s);
      assert(!again.items.some(o=>o.act==='dig'));
      assert.equal(again.s.bag.gp,h.s.bag.gp);
    }
  });
}
