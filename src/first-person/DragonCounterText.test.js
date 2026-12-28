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
