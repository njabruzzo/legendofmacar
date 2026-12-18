'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function marked(){
  const g=new Expedition(book,null,()=>.5);
  for(let n=2;n<=5;n++){g.floor.lever=true;g.travel(n);}
  g.xp(g.data.pacing.cumulativeXp-g.s.xp);
  for(let i=0;i<3;i++)g.command('train','lore');
  const matron=g.mobs.find(m=>m.key==='drowMatron');
  g.s.ix=matron.ix;
  Object.assign(g.p,{x:g.area.x,y:g.area.y+7.8});
  g.face(bearing(g.p,matron)-g.p.yaw);
  g.command('power',0);
  assert(g.galleryStrike);
  g.p.yaw=0;
  return g;
}

test('Lightning samples movement at contact and keeps the impact through the rest of the frame',()=>{
  for(const hz of [30,50,60,100,120]){
    const g=marked(),mark=g.galleryStrike;
    mark.remaining=.005;
    g.p.y=mark.y-1.55;
    const hp=g.s.party[0].hp,start=g.p.y;
    g.tick(1/hz,{forward:1});
    assert.equal(g.s.party[0].hp,hp-20,hz+' Hz');
    assert.equal(g.fx.hurt,20);
    assert(g.fx.galleryImpact);
    assert(Math.abs(start-g.p.y-3.62/hz)<1e-9,'One full movement interval');
    assert(Math.abs(g.galleryImpact.remaining-(.28-1/hz+.005))<1e-9);
  }
});

test('An earlier maul strike can kill the mage. A later one cannot survive lethal lightning',()=>{
  for(const hz of [30,50,60,100,120])for(const contact of [.005,.015,.019]){
    const g=marked(),mage=g.mobs.find(m=>m.key==='drowMage');
    // Place the mage in reach, as if he pursued Macar into the hall.
    Object.assign(mage,{x:g.p.x,y:g.p.y-1.5,hp:1,cd:9,mode:'chase'});
    g.timers.swing=0;
    g.s.party[0].hp=1;
    g.rng=()=>.999;
    g.command('attack');
    assert.equal(g.pendingStrike.target,mage);
    g.pendingStrike.remaining=contact;
    g.galleryStrike.remaining=.015;
    const xp=g.s.xp,start=g.time;
    for(let i=0;i<Math.ceil(hz*.02)&&g.galleryStrike;i++)g.tick(1/hz);
    const survived=contact<=.015;
    assert.equal(g.s.dead,!survived,hz+' Hz, contact '+contact);
    assert.equal(g.s.xp,xp+(survived?mage.xp:0));
    assert.equal(g.mobs.includes(mage),!survived);
    assert.equal(g.galleryStrike,null);
    assert.equal(g.pendingStrike,null);
    if(survived)assert(g.fx.swing&&!g.fx.galleryImpact);
    else{
      assert(g.fx.galleryImpact&&!g.fx.swing);
      assert(Math.abs(g.time-start-.015)<1e-9,'Stop at the lethal impact');
    }
  }
});

test('A held attack starts once after the flash without aging the attack twice',()=>{
  const g=marked();
  g.galleryStrike.remaining=.005;
  g.timers.swing=0;
  g.p.yaw=Math.PI;
  g.tick(.02,{attack:true});
  const {timing}=require('./Maul');
  assert.equal(g.pendingStrike.remaining,timing.contact);
  assert.equal(g.timers.swing,timing.duration);
  assert.equal(g.fx.galleryImpact,true);
  assert.equal(g.fx.hurt,20);
});

test('Held maul resumes before later lightning in the same frame',()=>{
  const g=marked();
  g.galleryStrike.remaining=.015;
  g.timers.swing=.005;
  g.p.yaw=Math.PI;
  g.tick(.02,{attack:true});
  const {timing}=require('./Maul');
  assert(g.fx.galleryImpact);
  assert(Math.abs(g.timers.swing-(timing.duration-.015))<1e-9);
});
