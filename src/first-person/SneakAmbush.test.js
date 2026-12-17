'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const {timing}=require('./Maul');
const book=require('../campaign/maps/campaign-levels.json');

// Walk from spawn through East Cut. Pick out the first sentry when the
// Bluff prompt appears and stop on the first frame that allows surprise.
function walk(hz,sneak=true,run=false){
  const g=new Expedition(book,null,()=>.65),dt=1/hz;
  for(const ix of [1,4,3]){
    const q=g.world.areas[ix];
    for(let i=0;i<hz*8&&dist(g.p,q)>.13;i++){
      g.face(bearing(g.p,q)-g.p.yaw);
      g.tick(dt,{forward:1});
    }
    assert.ok(dist(g.p,q)<=.13);
  }
  for(let i=0;i<hz*13&&!g.s.combat&&!g.ambushTarget;i++){
    const target=g.approach()?g.aim(13):g.world.areas[7];
    g.face(bearing(g.p,target)-g.p.yaw);
    g.tick(dt,{forward:1,sneak,run});
  }
  return g;
}

for(const hz of [30,60,120]){
  const g=walk(hz),m=g.ambushTarget;
  assert.equal(m?.key,'goblin');
  assert.equal(g.s.combat,null);
  assert.equal(g.approach().name,'Bluff the sentry');
  const hp=m.hp,xp=g.s.xp,kills=g.s.kills;
  g.command('attack');
  assert.ok(g.pendingStrike.surprise);
  assert.ok(g.s.combat&&g.floor.awake[7]&&g.floor.foes[7].every(o=>o.mode==='chase'));
  assert.equal(g.approach(),null);
  assert.equal(g.ambushTarget,null);
  const frames=Math.ceil(timing.contact*hz-1e-8);
  for(let i=0;i<frames-1;i++)g.tick(1/hz,{sneak:true,forward:1});
  assert.equal(m.hp,hp);
  g.tick(1/hz,{sneak:true,forward:1});
  assert.equal(g.message,'Ambush · 20 damage');
  assert.equal(m.hp,hp-20);
  assert.equal(g.s.xp,xp+m.xp);
  assert.equal(g.s.kills,kills+1);

  const quiet=walk(hz),target=quiet.ambushTarget;
  let steps=0;
  while(!quiet.s.combat&&steps++<hz*2){
    quiet.face(bearing(quiet.p,target)-quiet.p.yaw);
    quiet.tick(1/hz,{forward:1,sneak:true});
  }
  assert.ok(quiet.s.combat&&dist(quiet.p,target)<1.9);
  assert.ok(steps/hz>.4&&steps/hz<.65);
  assert.equal(quiet.ambushTarget,null);

  for(const run of [false,true]){
    const seen=walk(hz,false,run),range=run?11:7.1;
    const distance=dist(seen.p,seen.aim(13));
    assert.ok(seen.s.combat&&distance<range&&distance>range-.3);
    assert.equal(seen.ambushTarget,null);
  }
}

{
  const g=walk(60);
  g.command('check');
  assert.ok(g.floor.cleared.includes(7));
  assert.equal(g.s.kills,0);
  assert.equal(g.ambushTarget,null);
}
{
  const g=walk(60);
  g.floor.awake[7]=true;
  assert.equal(g.ambushTarget,null);
  g.tick(1/60,{sneak:true});
  assert.ok(g.s.combat);
  g.command('attack');
  assert.equal(g.pendingStrike.surprise,false);
}
for(const escort of [false,true]){
  const g=new Expedition(book,null,()=>.65);
  g.floor.lever=true;
  g.command('travel',2);
  const king=g.goblinKing;
  const m=escort?g.floor.foes[king.ix].find(o=>o!==king):king;
  Object.assign(g.p,{x:m.x,y:m.y+3,yaw:0});
  g.tick(.02,{sneak:true});
  assert.ok(g.s.combat&&g.floor.awake[king.ix]);
  assert.equal(g.ambushTarget,null);
}
