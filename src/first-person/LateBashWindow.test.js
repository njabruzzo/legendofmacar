'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function duel({boss=false,hp=100}={}){
  const g=new Expedition(book,null,()=>.95);
  if(boss)for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
  g.mobs=[];g.spawn(0,[boss?'stoneLord':'goblin'],false);
  g.s.scout=3;g.s.party[3].up=true;
  const m=g.mobs[0];
  assert.equal(m.boss,boss);
  Object.assign(m,{x:g.p.x,y:g.p.y-1.8,sx:g.p.x,sy:g.p.y-1.8,hp,max:hp,hits:1,yaw:Math.PI});
  g.alert(0);m.cd=.245;
  g.s.combat.kin=[0,0,0,.115,0];
  for(let i=0;i<111;i++)g.tick(.005);
  g.strike();
  for(let i=0;i<39;i++)g.tick(.005);
  // The maul lands at 5 ms, the bash at 15 ms, the sweep would land at 75 ms.
  const a=g.company[0];
  assert.equal(a.enemy,m);
  assert(Math.abs(a.wind-.015)<1e-9);
  assert.equal(g.pendingStrike.target,m);
  assert(Math.abs(g.pendingStrike.remaining-.005)<1e-9);
  assert(Math.abs(m.wind-.075)<1e-9);
  return {g,m,a};
}

for(const hz of [50,60,90,120,144,200,240])for(const reload of [false,true]){
  const {g,m}=duel(),label=hz+' Hz, reload='+reload;
  for(let t=0;t<.02-1e-9;t+=1/hz)g.tick(Math.min(1/hz,.02-t));
  assert.equal(m.hp,67);
  const game=reload?new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.95):g;
  const foe=game.mobs.find(o=>o.ix===0&&o.key==='goblin');
  assert.equal(foe.hp,67,label);
  const {stagger,cd}=foe,kin=game.s.combat.kin[3];
  // The next contact lands at 768 ms, three milliseconds after stagger expires.
  for(let t=.02;t<.568-1e-9;t+=.01)game.tick(Math.min(.01,.568-t));
  game.strike();
  assert.equal(game.pendingStrike?.target,foe);
  for(let i=0;i<20;i++)game.tick(.01);
  assert.equal(foe.hp,47,'Stagger cannot extend into the next hit at '+label);
  assert(Math.abs(stagger-.745)<1e-9,'Stagger at '+label);
  assert(Math.abs(cd-1.645)<1e-9,'Enemy cooldown at '+label);
  assert(Math.abs(kin-2.645)<1e-9,'Bash cooldown at '+label);
}
{
  const {g,m,a}=duel({hp:30});
  g.tick(.02);
  assert.equal(g.s.combat,null);
  assert.equal(g.fx.kin.actor,a);
  assert.equal(a.recovery,.46,'Show the full finishing pose');
  assert(!g.mobs.includes(m));
  g.tick(.02);
  assert(Math.abs(a.recovery-.44)<1e-9);
  assert.equal(g.s.kills,1);
}
{
  const {g,m,a}=duel({hp:10});
  g.tick(.02);
  assert(!g.mobs.includes(m));
  assert(!g.fx.kin&&!a.wind&&!a.enemy,'An earlier lethal maul strike cancels the bash');
  assert.equal(g.s.kills,1);
}
{
  const {g,m}=duel({boss:true});
  g.tick(.02);
  assert(g.fx.kin.amount>0);
  assert(!m.stagger&&Math.abs(m.wind-.055)<1e-9,'Boss keeps its committed sweep');
  for(let i=0;i<3;i++)g.tick(.02);
  assert.equal(m.outcome,'hit');
}
console.log('Bash timing after an earlier maul hit, reload, finishing pose and boss immunity passed');
