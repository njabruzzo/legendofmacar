'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);

for(let floor=1;floor<=10;floor++){
  test('Restored ruby door requires its own guardians on floor '+floor,()=>{
    const g=new Expedition(book,null,()=>.5);
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    const door=g.rooms.find(r=>r.action==='door');
    assert.ok(door);
    const other=g.mobs.find(m=>m.ix!==door.ix);
    for(const m of g.floor.foes[other.ix])m.guard='false';
    const ordinary=reload(g);
    for(const m of ordinary.floor.foes[other.ix])m.hp=0;
    ordinary.cleanup();
    assert.ok(!ordinary.floor.guard,'An unrelated encounter opened the lever');

    g.s.ix=door.ix;
    g.s.look=null;
    g.use();
    assert.equal(g.floor.foes[door.ix].length,g.data.rubyGuardian.count);
    for(const m of g.floor.foes[door.ix])delete m.guard;
    const restored=reload(g);
    const group=restored.floor.foes[door.ix];
    for(const m of group.slice(1))m.hp=0;
    restored.cleanup();
    assert.ok(!restored.floor.guard);
    group[0].hp=0;
    restored.cleanup();
    assert.equal(restored.floor.guard,true);
    assert.equal(restored.active(door),'lever');
  });
}

test('A stale cleared-room entry cannot prevent the ruby lever from unlocking',()=>{
  const game=new Expedition(book,null,()=>.5);
  const door=game.rooms.find(r=>r.action==='door');
  game.s.ix=door.ix;
  game.s.look=null;
  game.use();
  game.floor.cleared.push(door.ix);
  const g=reload(game);
  const guards=g.floor.foes[door.ix];
  assert(guards.length);
  assert(!g.floor.guard);
  for(const guard of guards)guard.hp=0;
  g.cleanup();
  assert.equal(g.active(door),'lever');
  assert.equal(reload(g).active(door),'lever');
  assert.equal(g.floor.cleared.filter(ix=>ix===door.ix).length,1);
});

for(const alteredKeys of [false,true]){
  test('An occupied ruby room overrides stale progress, altered identities='+alteredKeys,()=>{
    const game=new Expedition(book,null,()=>.5);
    const door=game.rooms.find(r=>r.action==='door');
    game.s.ix=door.ix;
    const ruby=game.items.find(item=>item.act==='door');
    Object.assign(game.p,{x:ruby.x,y:ruby.y+1.2,yaw:0});
    game.s.look=null;
    game.use();
    game.floor.guard=!alteredKeys;
    game.floor.lever=true;
    if(alteredKeys)for(const foe of game.floor.foes[door.ix])foe.key='orc';
    const g=reload(game);
    assert.equal(g.active(door),'door');
    assert.equal(g.stair,false);
    g.s.combat=null;
    g.travel(2);
    assert.equal(g.s.n,1);
    const clear=()=>{
      const group=g.floor.foes[door.ix];
      assert.ok(group.length);
      for(const foe of group)foe.hp=0;
      g.cleanup();
    };
    clear();
    if(alteredKeys){
      assert.equal(g.active(door),'door','unrelated foes cannot release the lever');
      g.use();
      clear();
    }
    assert.equal(g.active(door),'lever');
    g.use();
    assert.equal(reload(g).active(door),'lift');
  });
}
