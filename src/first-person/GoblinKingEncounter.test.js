'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const rng=()=>.6; // One rune kills the escort, two kill the King.
let g=new Expedition(book,null,rng);
const reload=()=>{g=new Expedition(book,JSON.parse(JSON.stringify(g.s)),rng);};

// Enter through the first lift. Walk the quiet route through the warren so
// detection, attacks, rewards and stair access all use campaign state.
g.floor.lever=true;
g.command('travel',2);
const room=id=>g.rooms.find(r=>r.id===id);
const hall=room('king-hall').ix;
function walk(to,reached){
  for(let i=0;i<300&&!reached();i++){
    g.p.yaw=bearing(g.p,to);
    g.tick(1/30,{forward:1});
  }
  assert.ok(reached(),'Could not reach destination from '+g.room.name);
}
function enter(id){
  const area=g.world.areas[room(id).ix];
  walk(area,()=>dist(g.p,area)<.15);
  assert.equal(g.room.id,id);
}
function use(act){
  const item=g.items.find(o=>o.act===act);
  walk(item,()=>g.nearby()===item);
  g.command('use');
}
for(const id of ['four-way','bronze-hall','warren-mouth','warren-stair','stair-chamber'])enter(id);
use('stair');
assert.equal(g.fx.travel,undefined);
assert.match(g.message,/Goblin King/);
enter('stair-chamber');
enter('warren-stair');
assert.equal(g.s.combat,null);
assert.equal(g.checkFor(g.rooms[hall]),null);
walk(g.world.areas[hall],()=>!!g.s.combat);
assert.ok(g.floor.awake[hall]);
const [king,escort]=g.floor.foes[hall];
assert.deepEqual([king.key,escort.key],['goblinKing','goblinBoss']);
assert.ok(king.boss&&!escort.boss);
const {xp,kills}=g.s;
g.face(bearing(g.p,escort)-g.p.yaw);
g.command('power',0);
assert.ok(escort.hp<=0);
assert.equal(king.hp,king.max);
for(let i=0;i<30;i++)g.tick(1/30);
g.face(bearing(g.p,king)-g.p.yaw);
g.command('power',0);
assert.ok(king.hp>0&&king.hp<king.max);
reload();
assert.ok(g.s.combat);
assert.deepEqual(g.floor.foes[hall].map(m=>[m.key,m.hp,m.mode]),[[king.key,king.hp,'chase']]);
assert.equal(g.s.xp,xp+escort.xp);
assert.ok(!g.stair&&!g.floor.cleared.includes(hall));
for(let i=0;i<30;i++)g.tick(1/30);
g.command('power',0);
// A bolt released before the killing blow can still land.
for(let i=0;i<90&&g.shots.length;i++)g.tick(1/30,{block:true});
assert.equal(g.s.combat,null);
assert.equal(g.s.xp,xp+escort.xp+king.xp);
assert.equal(g.s.kills,kills+2);
reload();
assert.ok(g.stair&&g.floor.boss&&!g.floor.guard&&!g.floor.lever);
assert.ok(g.floor.cleared.includes(hall));
assert.ok(!g.mobs.some(m=>m.ix===hall));
enter('king-hall');
const tooth=g.data.quest.id,gold=g.s.bag.gp;
use('tooth');
assert.equal(g.s.bag.gp,gold-1);
reload();
assert.ok(g.s.found.includes(tooth));
assert.ok(!g.items.some(o=>o.act==='tooth'));
for(const id of ['king-hall','warren-stair','stair-chamber'])enter(id);
use('stair');
assert.equal(g.fx.travel,3);
g.command('travel',g.fx.travel);
assert.equal(g.s.n,3);
g.command('travel',2);
assert.equal(g.s.n,2);
assert.ok(g.stair&&!g.mobs.some(m=>m.ix===hall));
assert.ok(!g.s.altar.includes(tooth));
assert.equal(g.s.kills,kills+2);
console.log('Goblin King encounter, saved rewards and stair route passed');
