'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const leave of [false,true])for(const [day,used] of [['17',3],[17,'3'],[' 017 ',' 2 ']]){
  test('Dragon breath history survives text counters, away='+leave+', '+JSON.stringify({day,used}),async()=>{
    const {game:seed}=await boot();
    for(let n=2;n<=9;n++){seed.floor.lever=true;seed.travel(n);}
    seed.s.days=17;
    Object.assign(seed.dragon,{breathDay:day,breathsUsed:used,breathCooldown:0,mode:'return'});
    if(leave)seed.travel(8);
    const data=new Map([[id,JSON.stringify(seed.s)]]);
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    for(let i=0;i<2;i++){
      const {game:g,listeners}=await boot({localStorage});
      assert.equal(g.s.n,leave?8:9);
      assert.equal(g.spentDragonBreaths?.remaining,3-Number(used));
      if(!leave)assert.equal(g.breathReady,Number(used)<3);
      listeners.pagehide({});
      g.s.days++;
      assert.equal(g.spentDragonBreaths,null);
      if(!leave)assert.ok(g.breathReady);
    }
  });
}

for(const n of [8,9])for(const kind of ['missing','blank','deadFirst','null','unknown','art','name','noDay']){
  test('Dragon breath identity '+kind+' on floor '+n,async()=>{
    const {game:seed}=await boot();
    for(let i=2;i<=9;i++){seed.floor.lever=true;seed.travel(i);}
    seed.s.days=17;
    const dragon=seed.dragon,ix=dragon.ix;
    if(n===8)seed.travel(8);
    Object.assign(dragon,{breathDay:' 017 ',breathsUsed:' 3 ',mode:'return',breathCooldown:0});
    if(kind==='deadFirst')seed.s.floors[9].foes[ix].unshift({...dragon,hp:0,breathsUsed:'1'});
    else if(kind==='noDay')delete dragon.breathDay;
    else{
      delete dragon.key;
      if(kind==='blank')dragon.key=' ';
      if(kind==='null')dragon.key=null;
      if(kind==='unknown')dragon.key='future';
      if(kind==='art')dragon.art='giant';
      if(kind==='name')dragon.name='Decoy';
    }
    const bytes=JSON.stringify(seed.s);
    const {game:g}=await boot({localStorage:{getItem:k=>k===id+'.checkpoint'?bytes:null,setItem(){}}});
    assert.equal(g.s.n,n);
    const spent=['missing','blank','deadFirst'].includes(kind);
    assert.equal(g.spentDragonBreaths?.remaining,spent?0:undefined);
    if(n===9)assert.equal(g.breathReady,kind==='noDay');
    const live=g.s.floors[9].foes[ix].find(m=>m.hp>0&&m.name===dragon.name);
    assert.equal(live.key,spent?'redDragon':dragon.key);
    if(kind==='noDay')assert.equal(live.breathDay,undefined);
  });
}
