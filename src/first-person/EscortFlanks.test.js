'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,dist,axes}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function approach(floor,d=2){
  const g=new Expedition(book,null,()=>.5);
  for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
  const a=g.world.areas.find(room=>room.boss);
  g.s.ix=a.ix;
  const [x,y]=axes[d];
  assert.ok(a.ports.includes(d));
  Object.assign(g.p,{x:a.x+x*7.8,y:a.y+y*7.8});
  assert.ok(g.world.free(g.p.x,g.p.y));
  const [boss,escort]=g.floor.foes[a.ix];
  g.face(bearing(g.p,boss));
  return {g,boss,escort};
}

for(const floor of [2,3,9]){
  test('Floor '+floor+' leaves both foes visible, separating the first rune from each entrance',()=>{
    for(const d of approach(floor).g.area.ports){
      const {g,boss,escort}=approach(floor,d);
      assert.ok(g.world.free(escort.x,escort.y,.35));
      assert.ok(g.world.clear(g.p,escort));
      assert.ok(g.world.clear(g.p,boss));
      assert.ok(dist(boss,escort)>4.5);
      assert.ok(dist(g.p,escort)>3);
      assert.equal(g.aim(14),boss);
      g.command('power',0);
      assert.ok(boss.hp<boss.max);
      assert.equal(escort.hp,escort.max);
      assert.equal(escort.mode,'chase');
      assert.equal(g.s.party[0].hp,g.s.party[0].max);
    }
  });
  test('Waiting at the south door of floor '+floor+' lets a single rune catch both',()=>{
    const {g,boss,escort}=approach(floor);
    g.alert(boss.ix);
    for(let i=0;i<160&&dist(escort,boss)>=4.5;i++)g.tick(.02);
    assert.ok(dist(escort,boss)<4.5);
    g.face(bearing(g.p,boss)-g.p.yaw);
    g.command('power',0);
    assert.ok(escort.hp<escort.max&&boss.hp<boss.max);
  });
  test('A pre-existing floor '+floor+' save retains its original escort position and health',()=>{
    const {g,boss,escort}=approach(floor);
    Object.assign(escort,{x:boss.x-3.3,y:boss.y,sx:boss.sx-3.3,sy:boss.sy,hp:3});
    const h=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
    assert.deepEqual(h.floor.foes[boss.ix][1],escort);
    h.command('power',0);
    assert.equal(h.floor.foes[boss.ix].length,1);
    assert.equal(h.floor.foes[boss.ix][0].key,boss.key);
  });
}

test('The Giant leaves the southern sidestep open from the western passage',()=>{
  for(const hz of [30,50,60,120]){
    const {g}=approach(9,3);
    const hp=g.s.party[0].hp;
    g.tick(1/hz);
    assert.ok(g.breathDanger);
    for(let i=0;i<1.4*hz;i++){
      const input=i<hz*.2?{}:i<hz*.7?{forward:1,run:true}:{side:1};
      g.tick(1/hz,input);
    }
    assert.ok(g.fx.breathImpact);
    assert.equal(g.s.party[0].hp,hp);
  }
});
