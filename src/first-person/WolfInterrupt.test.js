'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
require('./SkinWolf');
require('./Creatures');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function interrupt(bash,hp=100,cd=.38){
  const g=new Expedition(book,null,()=>.85);
  g.s.scout=bash?3:0;
  if(bash){
    g.s.party[3].up=true;
    g.rally();
  }
  g.mobs=[];
  g.spawn(0,['wolf'],false);
  g.alert(0);
  const [m]=g.mobs,x=g.p.x,y=g.p.y-1.6;
  Object.assign(m,{x,y,sx:x,sy:y,yaw:Math.PI,cd:bash?cd:0,hp});
  Object.assign(g.p,{yaw:0,pitch:0});
  if(bash){
    g.s.combat.kin=[0,0,0,0,0];
    for(let i=0;i<65;i++)g.tick(.01,{});
    const orbo=g.company.find(a=>a.ally===3);
    assert.equal(orbo.enemy,m);
    assert.ok(Math.abs(orbo.wind-.01)<1e-8);
  }else{
    g.think(m,.01);
    g.s.party[2].up=true;
    g.s.focus=3;
    for(let i=0;i<51;i++)g.tick(.01,{});
  }
  assert.equal(m.attack,'Pounce');
  // The enemy timer advances before the bash. Deadeye is immediate.
  const before={...m,wind:m.wind-(bash?.01:0)};
  assert.ok(Math.abs(before.wind-(bash?cd-.14:.01))<1e-8);
  const fields=Object.keys(m);
  if(bash)g.tick(.01,{});
  else g.strike(2);
  assert.equal(g.corpses.length,0);
  assert.deepEqual([m.hp,m.wind,m.cd,m.recovery,m.stagger,m.outcome],
    bash?[hp-7,0,1.65,.46,.75,'interrupted']:[hp-12,0,2.8,0,0,null]);
  assert.deepEqual(Object.keys(JSON.parse(JSON.stringify(m))).sort(),
    fields.concat('hitAt','damageTaken','hitSide').sort(),'No saved pose fields');
  return {g,m,before};
}

function pose(m,time,quiet=false){
  const {data}=MacarCreatures.draw(m,.015,time,quiet,m.yaw,1.6,Math.PI);
  let foot=Infinity;
  for(let i=2;i<data.length;i+=8)foot=Math.min(foot,data[i]);
  return {foot,nose:{...m.muzzle},data:data.slice()};
}

function checkPositions(a,b){
  assert.equal(a.length,b.length);
  let delta=0;
  for(let i=0;i<a.length;i+=8)for(let k=i;k<i+3;k++)delta=Math.max(delta,Math.abs(a[k]-b[k]));
  assert.ok(delta<1e-5,'Maximum vertex jump '+delta+' m');
}

for(const bash of [true,false])test((bash?'Shield bash':'Deadeye')+' brings a surviving wolf down without a second leap',()=>{
  const {g,m,before}=interrupt(bash);
  // Neither actor has been drawn. The first post-interrupt frame must
  // recover the pose even when the preceding pounce was off camera.
  const first=pose(m,g.time),last=pose(before,g.time);
  assert.ok(bash?last.foot<.06:last.foot>.55);
  checkPositions(first.data,last.data);
  const skipped=interrupt(bash);
  for(let i=0;i<8;i++)skipped.g.tick(.01,{});
  let previous=last;
  for(let i=0;i<=46;i++){
    if(i)g.tick(.01,{});
    const current=pose(m,g.time);
    const {x,y,z}=previous.nose;
    assert.ok(Math.hypot(current.nose.x-x,current.nose.y-y,current.nose.z-z)<.11,
      'Muzzle continuity at '+i*10+' ms');
    assert.ok(current.foot>=-.03&&current.foot<=previous.foot+.015,'Unexpected lift at '+i*10+' ms');
    if(i>=18)assert.ok(current.foot<.04,'Stay grounded from 180 ms through recovery');
    if(i===8)assert.deepEqual(pose(skipped.m,skipped.g.time).data,current.data,'Skipped frames');
    // Keep actual movement and yaw, with a stationary reduced-motion mesh.
    const idle={key:'wolf',size:m.size,x:m.x,y:m.y,yaw:m.yaw};
    checkPositions(pose(m,g.time,true).data,pose(idle,g.time,true).data);
    previous=current;
  }
});

// Orbo leaves nine HP. Deadeye finishes the wolf partway through the
// interrupted landing, before the earlier hit's flinch has worn off.
for(const [cd,ticks] of [[.55,0],[.15,8],[.38,14],[.38,18]])test(
  'Deadeye preserves an interrupted wolf at '+ticks*10+' ms after shield bash',()=>{
    const {g,m}=interrupt(true,16,cd);
    for(let i=0;i<ticks;i++)g.tick(.01,{});
    const live=pose(m,g.time);
    const hidden=interrupt(true,16,cd);
    for(let i=0;i<ticks;i++)hidden.g.tick(.01,{});
    for(const game of [g,hidden.g]){
      game.s.party[2].up=true;
      game.s.focus=3;
      game.strike(2);
      assert.equal(game.mobs.length,0);
      assert.equal(game.corpses.length,1);
      assert.deepEqual(Object.keys(game.floor.remains[0]).sort(),
        ['art','fallDir','flash','key','size','x','y','yaw']);
    }
    const death=(game,age,quiet=false)=>{
      const [body]=game.corpses;
      return MacarCreatures.draw(body,.045,game.time+age,quiet,body.yaw,1.6,Math.PI).data.slice();
    };
    checkPositions(death(g,0),live.data);
    checkPositions(death(hidden.g,0),live.data);
    const early=death(g,.08);
    assert.notDeepEqual(early,live.data);
    const settled=death(g,2);
    assert.deepEqual(death(g,0,true),settled);
    assert.deepEqual(death(g,.08),early,'Quiet or settled cache cannot replace the active fall');
  });
