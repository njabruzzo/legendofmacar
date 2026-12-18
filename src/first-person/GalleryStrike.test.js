'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
const matron=g=>g.mobs.find(m=>m.key==='drowMatron');
const mage=g=>g.mobs.find(m=>m.key==='drowMage');
function start(){
  const g=new Expedition(book,null,()=>.5);
  for(let n=2;n<=5;n++){g.floor.lever=true;g.travel(n);}
  g.xp(g.data.pacing.cumulativeXp-g.s.xp);
  for(let i=0;i<3;i++)g.command('train','lore');
  return g;
}
function enter(g,foe){
  g.s.ix=foe.ix;
  Object.assign(g.p,{x:g.area.x,y:g.area.y+7.8});
  assert.ok(g.world.free(g.p.x,g.p.y));
  g.face(bearing(g.p,foe)-g.p.yaw);
  g.command('power',0);
}
function tick(g,count,hz=50,input={}){
  for(let i=0;i<count;i++)g.tick(1/hz,input);
}
for(const hz of [30,50,60,120])test('One fixed warning and one impact at '+hz+' Hz',()=>{
  const g=start(),m=matron(g);
  assert.equal(g.galleryReady,true);
  enter(g,m);
  assert.ok(g.fx.galleryCast);
  assert.equal(g.galleryReady,false);
  assert.equal(m.hp,9);
  const hp=g.s.party[0].hp;
  tick(g,hz,hz);
  const focus=g.s.focus;
  g.command('power',0);
  assert.equal(g.s.focus,focus,'The shield never consumes another rune');
  assert.equal(m.hp,9);
  tick(g,hz*.6-1,hz);
  assert.ok(g.galleryStrike);
  assert.equal(g.s.party[0].hp,hp);
  g.tick(1/hz);
  assert.ok(g.fx.galleryImpact);
  assert.equal(g.s.party[0].hp,hp-20);
  assert.equal(g.galleryStrike,null);
  tick(g,hz*.3,hz);
  assert.equal(g.galleryImpact,null);
  assert.equal(g.s.party[0].hp,hp-20);
});

test('A lethal crossing, late reload, escape and final blow award the Matron only once',()=>{
  let g=start();
  // Leave less than a rune of health, just above the 30% threshold.
  const initialXP=g.s.xp,escort=g.mobs.find(m=>m.ix===matron(g).ix&&m.key==='drow');
  matron(g).hp=11;
  enter(g,matron(g));
  assert.equal(matron(g).hp,1);
  assert.equal(g.s.xp,initialXP+escort.xp);
  assert.equal(g.floor.boss,false);
  tick(g,35);
  const remaining=g.galleryStrike.remaining;
  g=reload(g);
  assert.equal(g.galleryStrike.remaining,remaining);
  tick(g,44);
  assert.ok(g.galleryStrike.remaining<.03);
  g=reload(g);
  const hp=g.s.party[0].hp,xp=g.s.xp,reward=matron(g).xp;
  assert.equal(g.galleryStrike.remaining,.65);
  g.p.yaw=0;
  tick(g,33,50,{forward:1});
  assert.ok(g.fx.galleryImpact);
  assert.equal(g.s.party[0].hp,hp);
  g=reload(g);
  assert.equal(g.galleryStrike,null);
  g.face(bearing(g.p,matron(g))-g.p.yaw);
  g.command('power',0);
  assert.equal(g.floor.boss,true);
  assert.equal(g.s.xp,xp+reward);
  assert.ok(mage(g),'No duplicate reward for the living mage');
  assert.equal(g.mobs.filter(m=>m.key==='drowMage').length,1);
  g=reload(g);
  g.cleanup();
  assert.equal(g.s.xp,xp+reward);
  assert.equal(g.galleryReady,false);
});

test('Defeating the mage before the hall bypasses the intervention',()=>{
  let g=start();
  const caster=mage(g),a=g.world.areas[caster.ix];
  g.s.ix=caster.ix;
  Object.assign(g.p,{x:a.x+7.8,y:a.y});
  g.face(bearing(g.p,caster)-g.p.yaw);
  g.command('power',0);
  assert.equal(mage(g),undefined);
  g=reload(g);
  assert.equal(g.galleryReady,false);
  tick(g,40); // Finish the mage cast before entering the hall.
  enter(g,matron(g));
  assert.equal(g.galleryStrike,null);
  tick(g,40);
  g.face(bearing(g.p,matron(g))-g.p.yaw);
  g.command('power',0);
  assert.equal(g.floor.boss,true);
  assert.equal(g.galleryStrike,null);
});

test('Cover, the exact rim, shield and dodge protect against the strike',()=>{
  for(const choice of ['cover','rim','shield','evade']){
    const g=start();
    enter(g,matron(g));
    const hp=g.s.party[0].hp;
    tick(g,79);
    if(choice==='rim')g.p.y-=g.galleryStrike.radius;
    else if(choice==='cover'){
      g.p.y-=1.4;
      g.area.posts.push({x:g.p.x,y:g.p.y+.7,r:.2});
    }else {g.timers[choice]=.1;g.dash={x:0,y:-1};}
    assert.equal(g.galleryDanger,choice==='shield'||choice==='evade');
    g.tick(.02);
    assert.ok(g.fx.galleryImpact);
    assert.equal(g.s.party[0].hp,hp);
  }
});

test('A lost caster or Matron cancels the mark without another intervention',()=>{
  for(const actor of [mage,matron]){
    const g=start();
    enter(g,matron(g));
    actor(g).hp=0;
    g.cleanup();
    assert.equal(g.galleryStrike,null);
    assert.equal(g.galleryReady,false);
    const loaded=reload(g);
    assert.equal(loaded.galleryStrike,null);
    assert.equal(loaded.galleryReady,false);
    if(actor===mage){
      tick(loaded,40); // The opening cast still needs to recover after reload.
      loaded.face(bearing(loaded.p,matron(loaded))-loaded.p.yaw);
      loaded.command('power',0);
    }
    assert.equal(loaded.floor.boss,true);
  }
});

test('Damaged mark data cannot cause a permanent shield or make the warning unfair',()=>{
  const g=start();
  enter(g,matron(g));
  Object.assign(g.galleryStrike,{remaining:.001,radius:0,duration:999});
  const restored=reload(g);
  assert.equal(restored.galleryStrike.remaining,.65);
  assert.equal(restored.galleryStrike.radius,1.6);
  assert.equal(restored.galleryStrike.duration,1.6);
  g.galleryStrike.remaining='forever';
  assert.equal(reload(g).galleryStrike,null);
});

test('Reload keeps a dodged gallery impact inside the evade window',()=>{
  const g=start();
  enter(g,matron(g));
  tick(g,79);
  g.dodge(1,0);
  const loaded=reload(g);
  assert.equal(loaded.galleryStrike.remaining,g.galleryStrike.remaining);
  const hp=loaded.s.party[0].hp;
  loaded.tick(.02);
  assert.ok(loaded.fx.galleryImpact);
  assert.equal(loaded.s.party[0].hp,hp);
});
