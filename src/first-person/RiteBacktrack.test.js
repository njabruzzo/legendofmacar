'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const bootPlay=require('./PlayHarness');

function use(g,action){
  const item=g.items.find(o=>o.act===action);
  assert.ok(item,action+' on floor '+g.s.n);
  // Approach the object from the room centre, away from wall pillars.
  g.s.ix=item.ix;
  const yaw=Math.atan2(item.x-g.area.x,g.area.y-item.y);
  Object.assign(g.p,{x:item.x-1.2*Math.sin(yaw),y:item.y+1.2*Math.cos(yaw),yaw});
  assert.equal(g.nearby(),item);
  g.command('use');
}
function lift(g,n){
  use(g,'return');
  assert.equal(g.fx.panel,'travel');
  g.command('travel',n);
  assert.equal(g.s.n,n);
}
function clear(g){
  for(const m of g.mobs)m.hp=0;
  g.cleanup();
}

test('Backtracking after the King keeps the compass on the lift to the relics or the unfinished rite',async()=>{
  for(const [hammer,anvil,hint,next] of [
    [false,false,/floors 8 and 9/,8],[true,false,/floor 9.*Anvil/,9],
    [false,true,/floor 8.*Hammer/,8],[true,true,/floor 10.*rite/,10]
  ]){
    const {game:g}=await bootPlay();
    for(let n=1;n<10;n++){
      clear(g);
      if(n===1){use(g,'door');clear(g);use(g,'lever');}
      if(n===8&&hammer)use(g,'hammer');
      if(n===9&&anvil)use(g,'anvil');
      use(g,'stair');
      assert.equal(g.fx.travel,n+1);
      g.command('travel',g.fx.travel);
    }
    // Visiting the throne floor alone must not redirect the campaign.
    lift(g,2);
    assert.equal(g.guide.goal.act,'stair');
    lift(g,10);
    clear(g);
    if(hammer&&anvil){use(g,'ritual');use(g,'smash');use(g,'smash');}
    for(let n=2;n<=7;n++){
      lift(g,n);
      g.s=JSON.parse(JSON.stringify(g.s));
      g.reload();
      assert.match(g.objective()[1],hint);
      assert.equal(g.guide.goal.act,'return');
      assert.equal(g.guide.ix,0);
    }
    lift(g,next);
    assert.equal(g.guide.goal.act,!hammer?'hammer':!anvil?'anvil':'smash');
    if(next===10){
      assert.equal(g.s.smashes,2);
      for(let i=0;i<5;i++)use(g,'smash');
      assert.equal(g.s.won,true);
    }
  }
});
