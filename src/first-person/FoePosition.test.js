'use strict';
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
for(const damage of [{x:9999},{x:null},{y:'bad'},{sx:null},{x:null,sy:null},{}]){
  const g=fresh(),m=g.mobs[0];
  const before={x:m.x,y:m.y,hp:m.hp};
  Object.assign(m,damage);
  const r=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
  const foe=r.mobs[0];
  assert.equal(foe.hp,before.hp);
  assert.ok([foe.x,foe.y,foe.sx,foe.sy].every(Number.isFinite));
  assert.ok(r.world.free(foe.x,foe.y,.35));
  assert.deepEqual([foe.x,foe.y],[before.x,before.y]);
  r.alert(foe.ix);
  for(let i=0;i<20;i++)r.tick(.02,{});
  assert.ok(Number.isFinite(foe.x+foe.y));
}

const g=fresh(),pair=g.mobs.slice(0,2);
const expected=pair.map(m=>[m.x,m.y]);
for(const m of pair){m.x=null;m.sx=9999;}
const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
assert.deepEqual(restored.mobs.slice(0,2).map(m=>[m.x,m.y]),expected);

const journey=fresh();
let recovered=0;
for(let n=1;n<=10;n++){
  if(n>1){journey.floor.lever=true;journey.travel(n);}
  const save=JSON.parse(JSON.stringify(journey.s));
  for(const group of Object.values(save.floors[n].foes)){
    for(const m of group)m.x=m.y=m.sx=m.sy=null;
  }
  const loaded=new Expedition(book,save,()=>.5);
  assert.equal(loaded.mobs.length,journey.mobs.length);
  for(const [i,m] of loaded.mobs.entries()){
    if(m.hp<=0)continue;
    const original=journey.mobs[i];
    assert.deepEqual([m.x,m.y],[original.x,original.y]);
    assert.ok(loaded.world.free(m.x,m.y,.35));
    recovered++;
  }
}
assert.ok(recovered>0);
console.log('Recovered '+recovered+' foe positions across ten floors');

const chase=fresh(),moving=chase.mobs[0];
moving.mode='chase';
moving.x=chase.p.x;
moving.y=chase.p.y;
const resumed=new Expedition(book,JSON.parse(JSON.stringify(chase.s)),()=>.5);
assert.deepEqual([resumed.mobs[0].x,resumed.mobs[0].y],[moving.x,moving.y]);

// A save between lethal damage and cleanup still owes one defeat and one body.
for(const damage of [{x:{toString:null}},{y:null,sx:null,sy:null},{x:9999},{alias:true},{}]){
  const game=fresh(),enemy=game.mobs[0];
  game.alert(enemy.ix);
  const kills=game.s.kills;
  if(damage.alias){enemy.x+=1600;enemy.y-=16;}
  Object.assign(enemy,{hp:0},damage);
  const resume=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
  const loaded=resume(game);
  loaded.cleanup();
  assert.equal(loaded.s.kills,kills+1);
  const body=loaded.floor.remains.at(-1);
  assert([body.x,body.y,body.fallDir,body.yaw].every(Number.isFinite));
  assert(loaded.world.free(body.x,body.y,0));
  if(!Object.keys(damage).length)assert.deepEqual([body.x,body.y],[enemy.x,enemy.y]);
  const again=resume(loaded);
  again.cleanup();
  assert.equal(again.s.kills,kills+1);
  assert.equal(again.corpses.length,loaded.corpses.length);
}
