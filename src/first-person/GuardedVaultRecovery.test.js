'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const save='legendofmacar.underworld.book1.v2';

for(const act of ['panel','vault']){
  test('A stale clear cannot release the '+act+' before the last vault guard falls',async()=>{
    const {game:seed}=await boot();
    const seal=seed.items.find(o=>o.act==='panel'&&seed.rooms[o.ix].id==='goblin-post');
    const ix=seal.ix;
    seed.s.ix=ix;
    Object.assign(seed.p,{x:seal.x,y:seal.y+(act==='panel'?1.3:.35),yaw:0});
    seed.floor.cleared.push(ix);
    if(act==='vault')seed.floor.open[ix]=true;
    let state=seed.s;
    for(const remaining of [2,1,0]){
      const raw=JSON.stringify(state);
      const slot=remaining===1?save+'.checkpoint':save;
      const {game:g,elements,listeners}=await boot({localStorage:{getItem:k=>k===slot?raw:null,setItem(){}}});
      assert(!g.s.combat);
      assert.equal(g.floor.foes[ix].length,remaining);
      assert.equal(g.floor.cleared.filter(i=>i===ix).length,1);
      assert.equal(g.nearby()?.act,act);
      const xp=g.s.xp,bag={...g.s.bag};
      listeners.keydown({key:'e',preventDefault(){}});
      if(remaining){
        assert.match(g.message,/guarded/);
        assert.match(elements.hint.innerHTML,/Guarded/);
        assert.equal(g.s.xp,xp);
        assert.deepEqual({...g.s.bag},bag);
        assert.equal(!!g.floor.open[ix],act==='vault');
        assert(!g.floor.vaults[ix]);
        g.floor.foes[ix][0].hp=0;
        g.cleanup();
      }else{
        assert.equal(g.s.xp,xp+(act==='panel'?120:150));
        assert(g.floor.open[ix]);
        assert.equal(!!g.floor.vaults[ix],act==='vault');
        assert.equal(g.s.bag.starmetal,bag.starmetal+(act==='vault'?1:0));
        const claimed=JSON.stringify(g.s);
        const {game:again}=await boot({localStorage:{getItem:k=>k===save?claimed:null,setItem(){}}});
        assert(!again.items.some(o=>o.ix===ix&&o.act===act));
        assert.equal(again.s.xp,g.s.xp);
      }
      state=g.s;
    }
  });
}

for(const floor of [7,10]){
  test('Escaping the ruby encounter leaves the floor '+floor+' vault usable',async()=>{
    let {game:g}=await boot();
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.command('travel',n);}
    const door=g.items.find(o=>o.act==='door'),ix=door.ix;
    const aim=(act,reach)=>{
      const item=g.items.find(o=>o.ix===ix&&o.act===act),room=g.world.areas[ix];
      const yaw=Math.atan2(item.x-room.x,room.y-item.y);
      g.s.ix=ix;
      Object.assign(g.p,{x:item.x-Math.sin(yaw)*reach,y:item.y+Math.cos(yaw)*reach,yaw});
      assert.equal(g.nearby()?.act,act);
    };
    assert.equal(g.rooms[ix].foes.length,0);
    aim('door',1.2);
    g.command('use');
    assert(g.s.combat);
    assert(g.interactionGuarded('panel',ix)&&g.interactionGuarded('vault',ix));
    const entry=g.world.areas[0];
    g.s.ix=0;
    Object.assign(g.p,{x:entry.x,y:entry.y+2.45});
    for(let i=0;i<130&&g.s.combat;i++)g.tick(.05);
    assert(!g.s.combat);
    assert(g.floor.foes[ix].some(m=>m.guard&&m.hp>0));
    assert(!g.floor.cleared.includes(ix));
    aim('panel',1.3);
    g.command('use');
    assert(g.floor.open[ix]);
    const raw=JSON.stringify(g.s);
    ({game:g}=await boot({localStorage:{getItem:k=>k===save?raw:null,setItem(){}}}));
    assert(!g.s.combat&&g.floor.foes[ix].some(m=>m.guard&&m.hp>0));
    aim('vault',1.2);
    g.command('use');
    assert(g.floor.vaults[ix]);
    assert(!g.floor.guard&&!g.floor.lever);
  });
}
