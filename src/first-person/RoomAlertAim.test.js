'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const mode of ['idle','return'])test('A new room alert replaces the old search behind a pillar, mode='+mode,()=>{
  const g=fresh();
  g.spawn(0,['orc'],false);
  const m=g.floor.foes[0][0],post=g.area.posts[1];
  g.mobs=[m];
  Object.assign(m,{x:post.x+3,y:post.y,yaw:-Math.PI/2,mode,last:{x:post.x+4,y:post.y}});
  Object.assign(g.p,{x:post.x-1.1,y:post.y});
  assert(!g.world.clear(m,g.p));
  const start=m.x,alertX=g.p.x;
  g.alert(0);
  g.p.y+=.3;
  assert(!g.world.clear(m,g.p));
  g.enemyStep(m,.02);
  assert(m.x<start,'Move toward the alert, not the previous search');
  assert.deepEqual(m.last,{x:alertX,y:post.y});
  assert.equal(m.lost,.02);
});

test('A sentry alerts a hidden ally once, then direct sight updates pursuit',()=>{
  const g=fresh();
  g.spawn(0,['orc','orc'],false);
  const [sentry,ally]=g.floor.foes[0],post=g.area.posts[1];
  g.mobs=[sentry,ally];
  Object.assign(g.p,{x:post.x-1.1,y:post.y});
  Object.assign(sentry,{x:g.p.x,y:g.p.y-3,mode:'idle'});
  Object.assign(ally,{x:post.x+3,y:post.y,mode:'idle',yaw:-Math.PI/2});
  assert(g.world.free(sentry.x,sentry.y,.35)&&g.world.free(ally.x,ally.y,.35));
  assert(g.world.free(g.p.x,g.p.y,.29));
  assert(g.world.clear(sentry,g.p)&&!g.world.clear(ally,g.p));
  const reported={x:g.p.x,y:g.p.y};
  g.enemyStep(sentry,.02);
  assert.equal(ally.mode,'chase');
  g.p.y+=.3;
  g.enemyStep(ally,.02);
  assert.deepEqual(ally.last,reported);
  Object.assign(g.p,{x:post.x+1.4,y:post.y-2});
  assert(g.world.free(g.p.x,g.p.y,.29)&&g.world.clear(ally,g.p));
  g.enemyStep(ally,.02);
  assert.deepEqual(ally.last,{x:g.p.x,y:g.p.y});
  assert.equal(ally.lost,0);
});
