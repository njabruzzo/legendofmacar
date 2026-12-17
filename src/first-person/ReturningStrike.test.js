'use strict';
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {bearing,gap}=require('./Underworld');

// Place the last pursuers past their return limit at the entrance.
// Combat ends before the committed maul reaches its target.
for(const stepBehindCover of [false,true]){
  const g=fresh(22),m=g.mobs[0],hall=g.world.areas[0];
  const x=hall.x-gap+.105,y=hall.y-hall.size+.025;
  Object.assign(g.p,{x:x-.75,y:y+.75});
  Object.assign(m,{x:x+.75,y:y-.75});
  g.p.yaw=bearing(g.p,m);
  const hp=m.hp;
  g.command('attack');
  assert.equal(g.pendingStrike.target,m);
  g.tick(.02,{});
  assert.equal(m.mode,'return');
  assert.equal(g.s.combat,null);
  if(stepBehindCover)g.p.x-=.32;
  for(let i=0;i<12&&g.pendingStrike;i++)g.tick(.02,{});
  assert.equal(g.pendingStrike,null);
  assert.equal(m.hp,hp);
  if(stepBehindCover)assert.match(g.message,/only air/);
  else assert.equal(g.fx.hit,false);
}
