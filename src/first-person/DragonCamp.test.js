'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const leave of [false,true]){
  test('Camp warns about spent dragon breath, touch='+coarse+', away='+leave,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    const camp=()=>{
      if(coarse){click('menu');click('camp');}
      else listeners.keydown({key:'t',preventDefault(){}});
      return elements.modal.innerHTML;
    };
    for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
    const dragon=g.dragon,day=g.s.days;
    assert.doesNotMatch(camp(),/red dragon/i);
    click('close');
    Object.assign(dragon,{breathsUsed:3,breathDay:day,mode:'return'});
    if(leave)g.travel(8);
    assert.match(camp(),/red dragon.*0 of 3 breaths.*dawn/i);
    click('close');
    assert.equal(g.s.days,day);
    assert.equal(dragon.breathsUsed,3);
    dragon.breathsUsed=1;
    assert.match(camp(),/2 of 3 breaths/);
    click('rest');
    assert.equal(g.s.days,day+1);
    assert.doesNotMatch(camp(),/red dragon/i);
    click('close');
    dragon.breathDay=g.s.days;dragon.hp=0;
    assert.doesNotMatch(camp(),/red dragon/i);
  });
}
