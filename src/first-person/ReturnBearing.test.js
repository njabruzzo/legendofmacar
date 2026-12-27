'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function fixture(coarse){
  const {game:g,listeners,elements:{modal}}=await boot({coarse});
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:coarse?1:0});
  function routes(){
    const before=JSON.stringify(g.s);
    click('map');
    const list=modal.innerHTML.match(/<details class="routes">([\s\S]*?)<\/details>/)?.[1];
    assert(list);
    assert.doesNotMatch(list,/data-cmd="(?:go|use)"/);
    click('close');
    assert.equal(JSON.stringify(g.s),before,'Reading a bearing must not move the party or change its marker');
    return list;
  }
  return {g,routes};
}

for(const coarse of [false,true]){
  test('Arrival lift bearings follow the player’s facing including offset landings, touch='+coarse,async()=>{
    const {g,routes}=await fixture(coarse);
    for(let n=2;n<=10;n++){
      g.floor.lever=true;
      g.travel(n);
      if(n===6||n===9){
        assert.match(routes(),/Arrival lift · 3 m southwest · behind left/);
        continue;
      }
      assert.equal(g.s.ix,0);
      g.p.yaw=0;
      assert.match(routes(),/Arrival lift · 3 m south · behind/);
      g.p.yaw=Math.PI;
      assert.match(routes(),/Arrival lift · 3 m south · ahead/);
      assert.equal(g.s.n,n);
    }
  });

  test('Only the return lift in the current room shows local directions, touch='+coarse,async()=>{
    const {g,routes}=await fixture(coarse);
    for(let n=2;n<=10;n++){g.floor.lever=true;g.travel(n);}
    g.floor.guard=g.floor.lever=true;
    g.refresh();
    const lifts=g.items.filter(a=>a.act==='return'&&a.ix!==0);
    assert.equal(lifts.length,2,'Both the Stair Chamber and Ruby Court now offer a return');
    for(const lift of lifts)g.floor.visited.push(lift.ix);
    const entrance=routes();
    assert.match(entrance,/Return lift/);
    assert.doesNotMatch(entrance,/Return lift · \d+ m/);
    for(const lift of lifts){
      g.s.ix=lift.ix;
      Object.assign(g.p,{x:lift.x+2.4,y:lift.y,yaw:0});
      const list=routes();
      assert.match(list,/Return lift · 3 m west · left/);
      assert.equal(list.match(/Return lift · \d+ m/g)?.length,1);
      assert.doesNotMatch(list,/Arrival lift · \d+ m/);
      assert.match(list,/data-cmd="mapRoutePin" data-arg="room-10-0"/);
      assert.equal(g.s.n,10);
    }
  });
}
