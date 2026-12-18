'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);

for(const [x,y] of [[55,23],[1648,0]]){
  test('Recover a goblin on solid ground at invalid coordinates '+x+', '+y,()=>{
    const g=fresh(),m=g.mobs[0];
    // Both points resolve to the goblin's cell, including a distant grid alias.
    assert.equal(g.world.cell(x,y).ix,m.ix);
    assert.ok(!g.world.free(x,y,.35));
    Object.assign(m,{x,y,hp:3});
    const h=reload(g),foe=h.mobs[0];
    assert.ok(h.world.free(foe.x,foe.y,.35));
    assert.equal(h.world.cell(foe.x,foe.y).ix,m.ix);
    assert.equal(foe.hp,3);
    assert.deepEqual(reload(h).mobs[0],foe);
  });
}

for(const i of [0,1]){
  test('Repair goblin '+i+' without displacing the pursuer at its home',()=>{
    const g=fresh(),missing=g.mobs[i],pursuer=g.mobs[1-i];
    Object.assign(pursuer,{x:missing.sx,y:missing.sy,mode:'chase'});
    missing.x=null;
    const h=reload(g),foe=h.mobs[i];
    assert.deepEqual(h.mobs[1-i],pursuer);
    assert.ok(h.world.free(foe.x,foe.y,.35));
    assert.ok(dist(foe,pursuer)>=.7);
    assert.deepEqual(reload(h).mobs.slice(0,2),h.mobs.slice(0,2));
  });
}

test('Keep a valid pursuit outside the original chamber',()=>{
  const g=fresh(),m=g.mobs[0];
  Object.assign(m,{x:g.p.x,y:g.p.y-1.2,mode:'chase'});
  assert.notEqual(g.world.cell(m.x,m.y).ix,m.ix);
  assert.ok(g.world.free(m.x,m.y,.35));
  assert.deepEqual(reload(g).mobs[0],m);
});

test('A player occupying a lost spawn keeps room to move on every floor',()=>{
  const g=fresh();
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.lever=true;g.travel(n);}
    assert.equal(g.s.n,n);
    for(const m of g.mobs){
      const state=JSON.parse(JSON.stringify(g.s));
      const i=g.floor.foes[m.ix].indexOf(m);
      state.floors[n].foes[m.ix][i].x=null;
      Object.assign(state.eye,{x:m.sx,y:m.sy});
      const h=new Expedition(book,state,()=>.5),foe=h.floor.foes[m.ix][i];
      assert.ok(h.world.free(foe.x,foe.y,.35));
      assert.ok(dist(foe,h.p)>=(m.key==='firegiant'?1.7:.7),n+' · '+m.key);
      for(const other of h.mobs)if(other!==foe&&other.hp>0){
        assert.ok(dist(foe,other)>=h.bodyRadius(foe)+h.bodyRadius(other));
      }
    }
  }
});

test('A legacy brazier repair leaves a pursuer at the original spawn',()=>{
  const g=fresh();
  g.floor.lever=true;g.travel(2);
  const hall=g.world.areas.find(a=>a.boss);
  const [boss,escort]=g.floor.foes[hall.ix];
  const fire=hall.props.find(p=>p.brazier);
  Object.assign(boss,{x:fire.x,y:fire.y});
  Object.assign(escort,{x:boss.sx,y:boss.sy,mode:'chase'});
  const h=reload(g),[moved,unchanged]=h.floor.foes[hall.ix];
  assert.deepEqual(unchanged,escort);
  assert.ok(dist(moved,unchanged)>=h.bodyRadius(moved)+h.bodyRadius(unchanged));
});
