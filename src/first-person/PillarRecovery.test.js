'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function behindPillar(hz,second=false){
  const g=fresh();
  g.s.scout=1;
  g.s.party[1].up=true;
  g.mobs=[];
  g.spawn(0,second?['goblin','goblin']:['goblin'],false);
  Object.assign(g.p,{x:29.2,y:67.95});
  const m=g.mobs[0];
  Object.assign(m,{x:28.05,y:66.35,sx:28.05,sy:66.35,cd:5,hp:100});
  if(second)Object.assign(g.mobs[1],{x:31.2,y:67.95,sx:31.2,sy:67.95,cd:5,hp:100});
  g.alert(0);
  g.s.combat.kin=[0,0,0,0,0];
  g.scoutStep(0);
  const a=g.company[0];
  Object.assign(a,{x:27,y:67.9});
  assert(g.world.free(a.x,a.y,.29));
  assert(!g.world.clear(a,g.p)&&g.world.clear(a,a.slot));
  assert(g.world.clear(a,m)&&g.world.clear(g.p,m));
  g.roll=()=>20;
  g.kinStep(1/hz);
  assert(a.wind>0&&a.enemy===m);
  if(second)return g;
  for(let i=0;i<hz&&a.wind;i++){
    g.scoutStep(1/hz);
    g.kinStep(1/hz);
  }
  assert(a.contact&&a.recovery>0&&m.hp>0&&m.hp<100);
  return g;
}

for(const hz of [30,60,144]){
  test('A pillar between Macar and Pordum does not end recovery on reload at '+hz+' Hz',()=>{
    const g=behindPillar(hz);
    const a=g.company[0],hp=g.mobs[0].hp;
    const h=new Expedition(book,JSON.parse(JSON.stringify(g.saveSnapshot())),()=>.5);
    const b=h.company[0];
    assert.equal(dist(a,b),0);
    assert.deepEqual(a.contact,b.contact);
    assert.equal(a.recovery,b.recovery);
    for(let i=0;i<hz;i++){
      for(const run of [g,h]){
        run.scoutStep(1/hz);
        run.kinStep(1/hz);
      }
      assert.equal(dist(a,b),0);
      assert.equal(a.recovery,b.recovery);
      assert.equal(h.floor.foes[0][0].hp,hp);
    }
  });
}

test('A saved pose blocked from both Macar and the combat slot is discarded',()=>{
  const g=behindPillar(60);
  const state=JSON.parse(JSON.stringify(g.saveSnapshot()));
  const pose=state.kinRecovery[0];
  pose.y=68.9;
  assert(g.world.free(pose.x,pose.y,.29));
  assert(!g.world.clear(pose,g.p)&&!g.world.clear(pose,g.company[0].slot));
  const h=new Expedition(book,state,()=>.5);
  assert(!h.company[0].recovery);
  assert(!h.company[0].contact);
  assert.equal(h.s.combat.kin[1],g.s.combat.kin[1]);
});

for(const hz of [30,60,144])for(const reload of [false,true]){
  test('A change of formation cannot redirect a committed miss at '+hz+' Hz, reload='+reload,()=>{
    let g=behindPillar(hz,true);
    g.mobs[0].hp=0;
    g.cleanup();
    const yaw=g.company[0].yaw;
    if(reload)g=new Expedition(book,JSON.parse(JSON.stringify(g.saveSnapshot())),()=>.5);
    assert.equal(g.company[0].yaw,yaw);
    const a=g.company[0],other=g.floor.foes[0].find(m=>m.hp>0);
    assert(a.wind>0);
    const step=()=>{
      g.time+=1/hz;
      g.scoutStep(1/hz);
      g.kinStep(1/hz);
    };
    for(let i=0;i<Math.ceil(.53*hz);i++){
      step();
      assert.equal(g.company[0],a);
      assert.notEqual(a.enemy,other);
    }
    assert.equal(a.wind,0);
    assert(a.recovery>0&&!a.contact);
    assert.equal(other.hp,100);
    for(let i=0;i<Math.floor(.2*hz);i++)step();
    if(reload){
      g=new Expedition(book,JSON.parse(JSON.stringify(g.saveSnapshot())),()=>.5);
      assert.equal(dist(g.company[0],a),0);
      assert.equal(g.company[0].recovery,a.recovery);
      assert(!g.company[0].contact);
    }
    for(let i=0;i<hz&&!g.company[0].wind;i++)step();
    assert.equal(g.company[0].enemy,g.floor.foes[0].find(m=>m.hp>0));
  });
}
