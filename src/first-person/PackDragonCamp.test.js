'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const floor of [7,9]){
  test('Pack on floor '+floor+' warns before restoring the red dragon’s daily breaths',async()=>{
    const {game:g,listeners,elements}=await boot({coarse:true});
    const tap=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    const preview=()=>{
      tap('pack');
      assert.match(elements.modal.innerHTML,/data-cmd="camp"/);
      tap('camp','pack');
      assert.match(elements.modal.innerHTML,/data-cmd="rest"/);
      return elements.modal.innerHTML;
    };
    const s=g.s,day=s.days;
    for(let n=2;n<=9;n++){
      g.floor.lever=true;g.travel(n);
      if(n===7){
        assert.doesNotMatch(preview(),/red dragon/i);
        tap('close');
      }
    }
    Object.assign(g.dragon,{breathDay:day,breathsUsed:3,mode:'return'});
    assert(!g.breathReady);
    if(floor===7)g.travel(7);
    assert.equal(s.n,floor);
    const food=s.bag.rations;
    assert.match(preview(),/red dragon has 0 of 3 breaths left today.*dawn/i);
    tap('close');
    assert.equal(s.days,day);
    assert.equal(s.bag.rations,food);
    assert.equal(g.spentDragonBreaths.remaining,0);
    assert.match(preview(),/0 of 3 breaths/);
    tap('rest');
    assert.equal(s.days,day+1);
    assert.equal(s.bag.rations,food-1);
    assert.doesNotMatch(preview(),/red dragon/i);
    tap('close');
    if(floor===7)g.travel(9);
    assert(g.breathReady);
    g.s.ix=3;
    Object.assign(g.p,{x:32,y:5,yaw:0});
    g.tick(1/60);
    assert(g.dragonBreath);
    assert.equal(g.dragon.breathDay,day+1);
    assert.equal(g.dragon.breathsUsed,1);
    assert.equal(g.spentDragonBreaths.remaining,2);
  });
}
