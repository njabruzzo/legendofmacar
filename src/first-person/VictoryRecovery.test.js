'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,angle,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function finish(hz,leader){
  const g=new Expedition(book,null,()=>.79);
  for(const p of g.s.party)p.up=true;
  g.floor.looted.push(1,2,3,4);
  g.refresh();g.s.scout=leader;g.rally();
  g.mobs=[];g.spawn(0,['goblin'],false);
  const m=g.mobs[0];
  Object.assign(m,{x:g.p.x,y:g.p.y-4,mode:'chase',wind:2,aim:Math.PI,hp:1});
  // Fendur finishes the fight while Talpor is still winding up.
  g.s.combat={kin:[0,10,0,10,.4]};
  for(let j=0;j<hz&&g.s.combat;j++)g.tick(1/hz);
  assert.equal(g.s.combat,null);
  const archer=g.company.find(a=>a.ally===2),caster=g.company.find(a=>a.ally===4);
  assert.equal(g.fx.kin.actor,archer);
  assert(archer.contact&&archer.recovery===.46);
  assert(caster.wind&&caster.enemy===m);
  return {g,archer,caster};
}

test('A finishing spell fades through recovery before the guide or follower sets off',()=>{
  for(const hz of [30,50,60,120])for(const leader of [1,2]){
    const {g,archer,caster}=finish(hz,leader);
    const impact=archer.contact,origin={...archer};
    for(let frame=1;frame<=Math.ceil(.46*hz)+1;frame++){
      const before={...g.company.find(a=>a.art===archer.art)};
      g.tick(1/hz);
      const a=g.company.find(o=>o.art===archer.art);
      assert.equal(new Set(g.company.map(o=>o.art)).size,4);
      assert.equal(g.company.length,4);
      assert(!caster.wind&&!caster.enemy&&!caster.contact&&!caster.recovery);
      assert(!g.fx.kin,'Recovery cannot replay damage or sound');
      assert.equal(g.s.kills,1);
      assert(dist(before,a)<=(leader===2?4.45:5.1)/hz+1e-8);
      assert(Math.abs(angle(a.yaw-before.yaw))<=(leader===2?5:6)/hz+1e-8);
      const remaining=.46-frame/hz;
      if(remaining>1e-8){
        assert.equal(a.contact,impact);
        assert(Math.abs(a.recovery-remaining)<1e-8);
        assert.equal(dist(a,origin),0);
      }else if(remaining<0)assert(!a.contact&&!a.recovery);
    }
    assert.equal(g.scout.art,Chambers.kin[leader].key);
    assert(g.scout.destination,'Guidance resumes within one tick of recovery');
  }
});
test('Rally and save restoration start cleanly during a finishing spell',()=>{
  const {g}=finish(60,2);
  const resumed=new Expedition(book,JSON.parse(JSON.stringify(g.s)));
  assert.equal(resumed.scout.art,'fendur');
  assert.equal(resumed.s.kills,1);
  g.command('rally');
  assert(g.assembly&&!g.scout);
  for(const game of [resumed,g]){
    assert.equal(game.company.length,4);
    for(const a of game.company)assert(!a.contact&&!a.wind&&!a.enemy&&!a.recovery);
    game.tick(.02);
    assert(!game.fx.kin);
  }
});
