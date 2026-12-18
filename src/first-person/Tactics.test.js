'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function hunt(...keys){
  const g=new Expedition(book,null,()=>.7);
  g.mobs=[];g.spawn(0,keys,false);g.alert(0);
  for(const [i,m] of g.mobs.entries()){
    const x=g.p.x+(i-(keys.length-1)/2)*1.6,y=g.p.y-4;
    Object.assign(m,{x,y,sx:x,sy:y,cd:1,yaw:Math.PI});
  }
  return g;
}

for(const hz of [30,60,90]){
  const dt=1/hz;
  // Wolves widen their line before body avoidance kicks in. They must
  // still close to pounce, even when another pounce is already committed.
  const g=hunt('wolf','wolf'),[a,b]=g.mobs;
  for(let i=0;i<3*hz;i++){
    for(const m of g.mobs){
      g.think(m,dt);
      assert(g.world.free(m.x,m.y,.35));
    }
    assert(dist(a,b)>=g.bodyRadius(a)+g.bodyRadius(b));
    if(i===hz/3-1){
      assert(a.x<a.sx&&b.x>b.sx,'Pack should split');
      assert(a.y>a.sy&&b.y>b.sy);
    }
  }
  assert(a.hits&&b.hits);
  assert.equal(a.attack,'Pounce');
  const lone=hunt('wolf','wolf'),[wolf,other]=lone.mobs;
  other.hp=0;lone.think(wolf,dt);
  assert(wolf.x>wolf.sx,'No flanking around a dead partner');

  // A shaman gives ground while recharging, holds a firing position,
  // then locks aim even if Macar closes the gap.
  const room=hunt('goblinShaman'),[caster]=room.mobs;
  room.think(caster,dt);
  assert(caster.moveForward<0,'Backpedal facing Macar');
  for(let i=1;i<hz+2;i++)room.think(caster,dt);
  assert(Math.abs(dist(caster,room.p)-5)<1e-6);
  assert.equal(caster.attack,'Cast');
  const {x,y,aim}=caster;
  room.p.y=y+1.5;room.p.x+=.5;
  room.think(caster,dt);
  assert.deepEqual([caster.x,caster.y,caster.aim],[x,y,aim]);

  // A cast finishing partway through a tick only flies for its remainder.
  // The warning must count down continuously across launch.
  for(const wind of [dt,dt*.65]){
    const cast=hunt('goblinShaman'),[shaman]=cast.mobs;
    Object.assign(shaman,{wind,casting:true,aim:bearing(shaman,cast.p)});
    const eta=cast.incoming().seconds;
    for(let step=1;step<=2;step++){
      cast.tick(dt);
      assert.equal(cast.shots.length,1);
      assert(Math.abs(cast.incoming().seconds-(eta-dt*step))<1e-8,
        'Bolt must not gain travel time during windup');
    }
  }

  // First room, right wall. A tiny diagonal slide must not consume
  // the whole movement budget as the caster turns to track Macar.
  const wall=hunt('drowMage'),[mage]=wall.mobs;
  Object.assign(wall.p,{x:35.85,y:64});
  Object.assign(mage,{x:37.5,y:64,sx:37.5,sy:64,cd:.75,hits:1});
  mage.yaw=bearing(mage,wall.p);
  for(let i=0;i<hz&&!mage.wind;i++){
    wall.think(mage,dt);
    assert(wall.world.free(mage.x,mage.y,.35));
  }
  assert(mage.wind>0&&Math.abs(mage.y-64)>.9,'Sidestep along the wall before attacking');
}

{
  const g=hunt('drowMage'),[m]=g.mobs;
  g.world.free=(x,y)=>y>=m.sy&&x<=m.sx;
  g.think(m,.04);
  assert(m.x<m.sx&&m.y===m.sy,'Use the open side when backed against stone');
}
{
  const g=hunt('orc','orc'),[hit,miss]=g.mobs;
  hit.outcome='hit';miss.outcome='miss';
  g.think(hit,.1);g.think(miss,.1);
  assert(dist(hit,g.p)<dist(miss,g.p),'Press the advantage after a hit');
}
for(const [guard,yaw,attack] of [[false,0,'Sweep'],[true,0,'Slam'],[true,Math.PI,'Sweep']]){
  const g=hunt('orc'),[m]=g.mobs;
  m.hits=1;m.cd=0;m.y=g.p.y-1.8;
  g.guarding=guard;g.p.yaw=yaw;
  g.think(m,.01);
  assert.equal(m.attack,attack);
  g.guarding=!guard;
  g.think(m,.01);
  assert.equal(m.attack,attack,'No mid-swing adaptation');
}
console.log('Pack flanking, caster spacing, corner escape and heavy pressure passed');
