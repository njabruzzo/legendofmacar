'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

test('Only the Holy Anvil pickup uses the relic art, leaving the forge and ritual intact',()=>{
  let g=new Expedition(book,null,()=>.5);
  function descend(n){
    g.floor.guard=g.floor.lever=true;
    g.command('travel',n);
    assert.equal(g.s.n,n);
    if(n>=8){
      for(const foe of g.mobs)foe.hp=0;
      g.cleanup();
    }
  }
  function use(action,art){
    const item=g.items.find(a=>a.act===action);
    assert.equal(item?.art,art,action+' artwork');
    g.s.ix=item.ix;
    Object.assign(g.p,{x:item.x,y:item.y+1.5});
    g.p.yaw=bearing(g.p,item);
    assert.equal(g.nearby(),item);
    g.command('use');
  }
  function claimedOnce(){
    assert.equal(g.s.found.filter(id=>id==='holy_anvil').length,1);
    assert.ok(!g.items.some(a=>a.act==='anvil'||a.art==='holyAnvil'));
  }
  for(let n=2;n<=8;n++)descend(n);
  use('hammer','hammer');
  descend(9);
  assert.equal(g.items.find(a=>a.act==='forge')?.art,'anvil');
  use('anvil','holyAnvil');
  claimedOnce();
  g=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
  claimedOnce();
  use('forge','anvil');
  assert.equal(g.fx.panel,'forge');
  descend(10);
  use('ritual','altar');
  assert.equal(g.altarTeeth,7);
  for(let i=0;i<7;i++)use('smash','anvil');
  assert.ok(g.s.won);
});
