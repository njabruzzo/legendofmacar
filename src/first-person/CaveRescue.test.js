'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const restore=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.6);

function cave(guarded=false){
  const g=fresh();
  for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
  const site=g.items.find(i=>i.act==='rescue');
  assert.ok(site,'Ogre Cave rescue landmark');
  g.s.ix=site.ix;
  assert.equal(g.room.id,'ogre-cave');
  if(!guarded){
    for(const guard of g.floor.foes[site.ix])guard.hp=0;
    g.cleanup();
  }
  faceRocks(g);
  return g;
}
function faceRocks(g){
  const site=g.items.find(i=>i.act==='rescue');
  Object.assign(g.p,{x:site.x+1.6,y:site.y,pitch:0});
  g.p.yaw=bearing(g.p,site);
  assert.equal(g.nearby()?.act,'rescue');
}
function gather(g){
  const nest=g.items.find(i=>i.act==='eggs');
  Object.assign(g.p,{x:nest.x,y:nest.y+1.5,yaw:0,pitch:0});
  assert.equal(g.nearby()?.act,'eggs');
  g.command('use');
  assert(!g.items.some(i=>i.act==='eggs'));
}
function advance(g,seconds){
  for(let i=0;i<Math.round(seconds*20);i++)g.tick(.05,{});
}
function rewards(g){
  return [g.s.xp,g.s.kills,g.s.bag.gp,g.floor.remains.length];
}

test('A stale cave clear cannot bypass even the last living guard',()=>{
  const g=cave(true),ix=g.s.ix;
  g.floor.cleared.push(ix);
  g.floor.foes[ix][0].hp=0;
  g.cleanup();
  const loaded=restore(g);
  assert.equal(loaded.floor.foes[ix].length,1);
  faceRocks(loaded);
  assert(loaded.interactionGuarded('rescue'));
  loaded.command('use');
  assert.match(loaded.message,/guarded/i);
  assert.equal(loaded.floor.rescue,0);
});

test('One Use clears three ten-second boulders, then pays rescue XP once independently of the nest',()=>{
  const g=cave();
  const [xp,kills,gold,bodies]=rewards(g);
  g.command('use');
  for(let i=0;i<3;i++){
    advance(g,9.95);
    assert.equal(g.floor.rescue,i);
    assert.deepEqual(rewards(g),[xp,kills,gold,bodies]);
    advance(g,.05);
    assert.equal(g.floor.rescue,i+1);
  }
  assert(Number.isFinite(g.ogreEscape));
  assert(Math.abs(g.time-g.ogreEscape)<1e-6);
  assert(!g.items.some(i=>i.act==='rescue'));
  assert(!g.mobs.some(m=>m.key==='ogress'));
  g.command('use');
  assert.deepEqual(rewards(g),[xp+185,kills,gold,bodies]);
  const loaded=restore(g);
  assert.equal(loaded.floor.rescue,3);
  assert(!loaded.items.some(i=>i.act==='rescue'));
  gather(loaded);
  const again=restore(loaded);
  again.command('use');
  advance(again,1);
  assert.deepEqual(rewards(again),[xp+185,kills,gold+90,bodies]);
});

test('Taking the eggs first leaves the rescue available. Leaving or reloading drops only partial work',()=>{
  const g=cave();
  const [xp,kills,gold,bodies]=rewards(g);
  gather(g);
  faceRocks(g);
  g.command('use');
  advance(g,16);
  assert.equal(g.floor.rescue,1);
  g.p.x+=2;
  advance(g,5);
  assert.equal(g.floor.rescue,1);
  faceRocks(g);
  g.command('use');
  advance(g,6);
  assert.equal(g.floor.rescue,1);
  const loaded=restore(g);
  assert.equal(loaded.floor.rescue,1);
  faceRocks(loaded);
  loaded.command('use');
  advance(loaded,9.95);
  assert.equal(loaded.floor.rescue,1);
  advance(loaded,.05);
  assert.equal(loaded.floor.rescue,2);
  advance(loaded,10);
  assert.equal(loaded.floor.rescue,3);
  assert.deepEqual(rewards(loaded),[xp+185,kills,gold+90,bodies]);
  assert(!loaded.items.some(i=>i.act==='eggs'));
});

test('Legacy ogress remains suppress a second payout but leave unclaimed eggs intact',()=>{
  const g=cave();
  delete g.floor.rescue;
  g.floor.remains.push({key:'ogress',art:'ogre',x:0,y:32,size:1.8,yaw:0,fallDir:0});
  const [xp,kills,gold,bodies]=rewards(g);
  const loaded=restore(g);
  assert.equal(loaded.floor.rescue,3);
  assert(!loaded.items.some(i=>i.act==='rescue'));
  assert.deepEqual(rewards(loaded),[xp,kills,gold,bodies]);
  gather(loaded);
  assert.deepEqual(rewards(restore(loaded)),[xp,kills,gold+90,bodies]);
});

test('Turning away stops work. Repeated Use cannot restart the clock or corrupt the dig sound',()=>{
  const g=cave();
  g.command('use');
  advance(g,6);
  g.face(Math.PI);
  advance(g,5);
  assert.equal(g.floor.rescue,0);
  faceRocks(g);
  g.command('use');
  for(let stage=1;stage<=2;stage++){
    advance(g,5);
    g.command('use');
    advance(g,4.95);
    assert.equal(g.floor.rescue,stage-1);
    advance(g,.05);
    assert.equal(g.floor.rescue,stage);
    assert.equal(g.fx.dig?.stage,stage,'Play uses the completed stage to set audio frequency');
  }
});

for(const [identity,paid,reason] of [
  [{key:'orc',art:'ogre'},false,'A known orc key overrides conflicting ogre artwork'],
  [{art:' ogre '},true,'Padded ogre artwork identifies the prisoner when the key is missing']
])test(reason,()=>{
  const g=cave();
  delete g.floor.rescue;
  g.floor.remains.push({...identity,x:0,y:32,size:1.8,yaw:0,fallDir:0});
  const before=rewards(g);
  const loaded=restore(g);
  for(const game of [loaded,restore(loaded)]){
    assert.equal(game.floor.rescue,paid?3:0);
    assert.equal(game.items.some(i=>i.act==='rescue'),!paid);
    assert.deepEqual(rewards(game),before);
  }
});

test('Westward movement stops in rescue range until the boulders are cleared',()=>{
  const g=cave();
  const site=g.nearby();
  const walk=(game,forward)=>{
    for(let i=0;i<30;i++)game.tick(1/60,{forward});
  };
  const start=g.p.x;
  walk(g,1);
  assert(g.p.x<start&&g.p.x>=-1.84,'Stop east of the boulders');
  assert(Math.abs(g.p.y-32.05)<1e-6);
  assert.equal(g.nearby()?.act,'rescue');
  g.command('use');
  advance(g,30);
  assert.equal(g.floor.rescue,3);
  walk(g,1);
  assert(g.p.x<site.x,'Walk through the cleared site');

  const old=cave();
  delete old.floor.rescue;
  old.p.x=site.x+.15;
  const loaded=restore(old);
  assert.equal(loaded.p.x,old.p.x,'Preserve the overlapping legacy position');
  walk(loaded,-1);
  assert(loaded.p.x>-1.84,'Back out east without clearing the stones');
  assert.equal(loaded.floor.rescue,0);
});
