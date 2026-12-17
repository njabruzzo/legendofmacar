'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../campaign/CampaignTable');
require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../campaign/OgreCave');
require('../crafting/CraftingEngine');
global.Chambers=require('./Chambers');
const book=require('../campaign/maps/campaign-levels.json');
const {Expedition}=require('./Underworld');
for(const state of ['dormant','fallen','living','restored']){
  test('Fendur search assistance: '+state,()=>{
    const g=new Expedition(book,null,()=>.2);
    const f=g.s.party[2];
    f.up=state!=='dormant';f.hp=state==='fallen'||state==='restored'?0:f.max;
    if(state==='restored')g.command('camp');
    g.roll=()=>6;
    const potions=g.s.bag.potion;
    g.command('search');
    assert.equal(g.s.bag.potion-potions,Number(state==='living'||state==='restored'));
  });
  for(const manual of [true,false]){
    test('Fendur trap assistance: '+state+' manual='+manual,()=>{
      const g=new Expedition(book,null,()=>.2);
      const f=g.s.party[2];
      f.up=state!=='dormant';f.hp=state==='fallen'||state==='restored'?0:f.max;
      if(state==='restored')g.command('camp');
      const a=g.world.areas.find(a=>a.trap);
      g.s.ix=a.ix;Object.assign(g.p,{x:a.x,y:a.y});
      g.roll=()=>5;
      const hp=g.s.party[0].hp;
      g.pressure(manual);
      assert.equal(g.s.party[0].hp===hp,manual&&(state==='living'||state==='restored'));
      assert.equal(g.floor.traps[a.ix],true);
    });
  }
}
test('Camp recovers recruited fallen brothers after save and reload',()=>{
  const first=new Expedition(book,null,()=>.2);
  for(const i of [1,2,4])Object.assign(first.s.party[i],{up:true,hp:0});
  const g=new Expedition(book,JSON.parse(JSON.stringify(first.s)),()=>.2);
  g.command('camp');
  assert.equal(g.livingKin().join(','),'1,2,4');
  assert.equal(g.company.length,3);
  assert.equal(g.s.party[3].up,false);
});
