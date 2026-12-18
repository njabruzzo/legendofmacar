'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
require('./Figures');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const fresh=state=>new Expedition(book,state,()=>.5);
function awaken(g,key){
  const item=g.items.find(a=>a.act===key);
  assert(item?.dormant,'Unrecruited brother has a dormant interaction');
  g.s.ix=item.ix;
  Object.assign(g.p,{x:item.x,y:item.y+1.2,yaw:0});
  g.p.yaw=bearing(g.p,item);
  assert.equal(g.nearby().act,key);
  g.command('use');
  return item;
}
const g=fresh();
assert.equal(g.nearby()?.act,'pordoom','First awakening is in reach from spawn');
assert.equal(g.kinRemains.length,4,'All four brothers have physical remains');
assert(g.kinRemains.every(a=>a.fallenAt<g.time&&a.size>1&&g.world.free(a.x,a.y)));
assert.equal(g.revivals.length,0);
const before=g.s.xp;
awaken(g,'pordoom');
assert.equal(g.allies,1,'Recruitment is committed before presentation');
assert.equal(g.s.xp,before+250);
assert(g.fx.awaken&&g.fx.speech.brother===1);
assert.equal(g.revivals.length,1);
assert(!g.items.some(a=>a.act==='pordoom'),'Cannot recruit the same brother twice');
const rise=g.revivals[0],body=g.kinRemains.find(a=>a.art==='pordoom');
const {pose,draw}=globalThis.MacarFigures;
assert.equal(pose(body,0,false).fall,1);
assert.equal(pose(rise,0,false).fall,1);
assert.equal(pose(rise,.7,false).fall,.5);
assert.equal(pose(rise,1.4,false).fall,0);
assert.equal(pose(rise,0,true).fall,0,'Reduced motion settles the apparition immediately');
assert.equal(pose(body,0,true).fall,1,'Reduced motion keeps bodies grounded');
const first=draw(rise,rise.z,0,false,rise.yaw).map(b=>Array.from(b.data));
assert(draw(rise,rise.z,0,false,rise.yaw).every(b=>!b.settled),'A rising actor must never cache a settled corpse');
const next=draw(rise,rise.z+.2,.7,false,rise.yaw);
assert(next.every(b=>Array.from(b.data).every(Number.isFinite)));
assert.notDeepEqual(next[0].data,Float32Array.from(first[0]));
assert(draw(body,body.z,0,false,body.yaw).every(b=>b.settled),'Static bodies reuse settled geometry');
// Saving mid-rise preserves recruitment and bodies without replaying the cinematic.
const restored=fresh(JSON.parse(JSON.stringify(g.s)));
assert.equal(restored.allies,1);
assert.equal(restored.revivals.length,0);
assert.equal(restored.kinRemains.length,4);
assert(!restored.items.some(a=>a.act==='pordoom'));
g.fx={};g.time=1.39;g.revivalStep();assert(!g.fx.speech);
g.time=1.4;g.revivalStep();assert.equal(g.fx.speech.brother,1);
assert.equal(g.revivals.length,0);
g.fx={};g.revivalStep();assert(!g.fx.speech,'Dialogue is emitted exactly once');
assert.equal(g.s.xp,before+250);
for(const key of ['fendur','orbo','talpor'])awaken(g,key);
assert.equal(g.allies,4);
assert.equal(g.kinRemains.length,4,'Physical remains stay after recruitment');
console.log('Revival: four dormant bodies, deterministic rise, single recruitment, reduced motion and save migration pass.');

// Any brother may be first. Reload after every choice, including mid-animation.
function verifyRecruitment(game,remaining){
  assert.equal(game.s.ix,0);
  assert.equal(game.allies,4-remaining.length);
  const pending=game.items.filter(item=>item.dormant).map(item=>item.act);
  assert.deepEqual(pending.sort(),remaining.slice().sort());
  assert.equal(game.canChooseRing,!remaining.includes('pordoom'));
  if(remaining.length){
    assert(remaining.includes(game.guide.goal.act));
    assert.equal(game.guide.name,globalThis.Chambers.kin.find(k=>k.key===game.guide.goal.act).name);
  }else assert.equal(game.guide.name,game.rooms[game.guide.ix].name);
}
function verifyOrder(game,remaining){
  verifyRecruitment(game,remaining);
  for(const key of remaining){
    const branch=fresh(JSON.parse(JSON.stringify(game.s)));
    const body=branch.kinRemains.find(actor=>actor.art===key);
    assert.equal(body.ix,0);
    const item=awaken(branch,key);
    assert.deepEqual([item.x,item.y],[body.x,body.y]);
    assert.equal(branch.revivals[0].art,key);
    assert.equal(branch.s.xp,game.s.xp+250);
    const pending=remaining.filter(other=>other!==key);
    verifyRecruitment(branch,pending);
    // Even an interaction queued before the first use must not award XP twice.
    branch.use(item);
    assert.equal(branch.s.xp,game.s.xp+250);
    const restored=fresh(JSON.parse(JSON.stringify(branch.s)));
    assert.equal(restored.s.xp,branch.s.xp);
    assert.equal(restored.revivals.length,0);
    verifyOrder(restored,pending);
  }
}
verifyOrder(fresh(),['pordoom','orbo','talpor','fendur']);

// Each pair overlaps in the interaction cone as Macar approaches from spawn.
// Turning toward the outer brother must select him over the nearer body.
for(const [side,outer,inner] of [[-1,'fendur','pordoom'],[1,'talpor','orbo']]){
  const game=fresh();
  for(let i=0;i<34;i++)game.tick(1/60,{forward:1});
  for(let i=0;i<8;i++)game.tick(1/60,{side});
  for(const key of [inner,outer]){
    const item=game.items.find(a=>a.act===key);
    game.p.yaw=bearing(game.p,item);
    assert.equal(game.nearby()?.act,key,'Face '+key+' to select his body');
  }
  game.command('use');
  assert.equal(game.revivals[0].art,outer);
  assert(game.items.some(item=>item.act===inner),'The nearer brother stays dormant');
}

testOverlap();
function testOverlap(){
  const game=fresh();
  awaken(game,'pordoom');
  awaken(game,'fendur');
  game.time=1.395;
  game.mobs=[];
  game.spawn(0,['orc'],false);
  Object.assign(game.mobs[0],{x:game.p.x,y:game.p.y-1.6,hp:10,cd:2});
  game.p.yaw=0;
  game.strike();
  // A maul impact splits this tick after both spirits finish rising.
  game.pendingStrike.remaining=.012;
  const voices=[];
  for(let i=0;i<3;i++){
    game.tick(.02,{forward:1});
    if(game.fx.speech)voices.push(game.fx.speech.brother);
  }
  assert.deepEqual(voices,[1,2],'Each awakening gets its own dialogue in recruitment order');
  assert.equal(game.revivals.length,0);
}
