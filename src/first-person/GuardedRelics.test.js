'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

async function restore(g){
  const raw=JSON.stringify(g.s);
  return boot({localStorage:{
    getItem:key=>key==='legendofmacar.underworld.book1.v2'?raw:null,
    setItem(){}
  }});
}

for(const [floor,act,title] of [[8,'hammer','Holy Hammer'],[9,'anvil','Holy Anvil']]){
  test(title+' needs the last defender down even with an old clear marker',async()=>{
    const {game:seed}=await boot();
    for(let n=2;n<=floor;n++){seed.floor.lever=true;seed.travel(n);}
    const relic=seed.items.find(item=>item.act===act),ix=relic.ix,id='holy_'+act;
    seed.s.ix=ix;
    Object.assign(seed.p,{x:relic.x,y:relic.y+1.5,yaw:0});
    seed.floor.cleared.push(ix);

    let previous=seed;
    for(const bossAlive of [true,false]){
      const {game:g,elements}=await restore(previous);
      assert(!g.s.combat,'Test the roster independently of the combat lock');
      assert(g.floor.cleared.includes(ix));
      const guards=g.floor.foes[ix];
      assert.equal(guards.some(m=>m.boss&&m.hp>0),bossAlive);
      assert(guards.some(m=>!m.boss&&m.hp>0));
      assert.equal(g.nearby()?.act,act);
      assert.match(elements.hint.innerHTML,/Guarded/);
      assert.doesNotMatch(elements.prompt.innerHTML,/Claim the Holy/);
      g.command('use');
      assert.match(g.message,/guarded/);
      assert(!g.s.found.includes(id)&&!g.floor.looted.includes(ix));
      for(const guard of guards)if(guard.boss||!bossAlive)guard.hp=0;
      g.cleanup();
      previous=g;
    }

    const {game:g,elements,listeners}=await restore(previous);
    assert.equal(g.floor.cleared.filter(i=>i===ix).length,1);
    assert(elements.prompt.innerHTML.includes('Claim the '+title));
    listeners.keydown({key:'e',preventDefault(){}});
    assert(g.s.found.includes(id));
    for(const h of [g,(await restore(g)).game]){
      assert(!h.items.some(item=>item.act===act));
      h.command('use');
      assert.equal(h.s.found.filter(key=>key===id).length,1);
      if(act==='hammer')assert.equal(h.s.gear.filter(key=>key===id).length,1);
    }
  });
}
