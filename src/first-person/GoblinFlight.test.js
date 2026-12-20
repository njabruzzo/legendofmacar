'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function lair(rng=()=>.5){
  const g=new Expedition(book,null,rng);
  for(let n=2;n<=2;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=g.goblinKing.ix;
  Object.assign(g.p,{x:48,y:21,yaw:0});
  g.guidance();
  return g;
}
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.6);
function wound(g,hp){
  const m=g.goblinKing;
  g.alert(m.ix);
  const loss=m.hp-hp;
  m.hp=hp;g.recoil(m,g.p,loss);g.cleanup();
}

for(const roll of [55,56])test('Below 30% HP a single d100 roll of '+roll+' survives saving',()=>{
  const g=lair(()=>(roll-.5)/100);
  wound(g,8);
  assert.equal(g.fx.morale,undefined);
  wound(g,7);
  assert.deepEqual(g.fx.morale,{roll,held:roll===55,escort:roll===56});
  const h=reload(g);
  assert.ok(h.goblinKing.moraleChecked);
  wound(h,6);
  assert.equal(h.fx.morale,undefined);
  assert.equal(!!h.goblinKing.flee,roll===56);
});

for(const hz of [30,50,60,120])test('Four approaches at '+hz+' Hz keep the King in his own hall',()=>{
  for(const [x,y] of [[0,1],[1,0],[0,-1],[-1,0]]){
    const g=lair(()=>.6),m=g.goblinKing,room=g.floor.foes[m.ix],guard=room[1];
    const {xp,kills}=g.s;
    Object.assign(g.p,{x:48+x*7.3,y:16+y*7.3});
    assert.ok(g.world.free(g.p.x,g.p.y));
    // A guard that has closed with the King still falls to the same rune.
    Object.assign(guard,{x:m.x-3.3,y:m.y});
    g.face(bearing(g.p,m));
    m.hp=20;
    g.command('power',0);
    assert.deepEqual(g.fx.morale,{roll:61,held:false,escort:false});
    assert.ok(m.flee);
    for(let i=0;i<4*hz&&m.flee;i++){
      g.tick(1/hz);
      assert.ok(g.world.free(m.x,m.y,.35));
      assert.equal(g.world.cell(m.x,m.y).ix,m.ix);
      if(i<hz*.5)assert.equal(m.y,m.sy);
    }
    assert.ok(m.cornered&&g.fx.cornered);
    assert.ok(m.y<10&&Math.abs(m.x-48)<.5);
    assert.deepEqual(g.floor.foes[m.ix],[m]);
    assert.ok(!g.floor.boss&&!g.stair);
    assert.equal(g.s.xp,xp+guard.xp);
    assert.equal(g.s.kills,kills+1);
    assert.ok(g.items.some(o=>o.act==='tooth'&&o.ix===m.ix));
    assert.ok(!g.s.found.includes(g.data.quest.id));
    const h=reload(g);
    assert.ok(h.goblinKing.cornered&&!h.goblinKing.flee);
    wound(h,0);
    h.cleanup();
    assert.equal(h.s.xp,xp+guard.xp+m.xp);
    assert.equal(h.s.kills,kills+2);
    assert.ok(h.stair&&h.floor.boss);
    assert.ok(h.items.some(o=>o.act==='tooth'&&o.ix===m.ix));
  }
});

test('A lethal rune never rolls morale, flees or resurrects an escort',()=>{
  const g=lair(()=>.92),m=g.goblinKing;
  g.face(bearing(g.p,m));
  m.hp=10;
  g.command('power',0);
  assert.ok(!g.fx.morale&&!m.flee&&!g.goblinKing);
  assert.ok(!reload(g).goblinKing);
});

test('Body-blocking the northern lane corners a fleeing King in reach of the maul',()=>{
  const g=lair(()=>.9),m=g.goblinKing;
  Object.assign(g.p,{x:49,y:13.2});
  wound(g,7);
  for(let i=0;i<100&&m.flee;i++)g.tick(.02);
  assert.ok(g.fx.cornered&&m.cornered);
  assert.ok(dist(g.p,m)<1.2&&m.y>g.p.y);
  g.face(bearing(g.p,m)-g.p.yaw);
  g.command('attack');
  for(let i=0;i<12;i++)g.tick(.02);
  assert.ok(!g.goblinKing);
});

test('The only living escort accelerates during flight and slows after a mid-flight kill',()=>{
  const g=lair(()=>.6),m=g.goblinKing,guard=g.floor.foes[m.ix][1];
  const {xp,kills}=g.s;
  wound(g,7);
  assert.ok(g.fx.morale.escort);
  const step=()=>{
    const p={x:guard.x,y:guard.y};
    g.tick(.02);
    return dist(p,guard)/.02;
  };
  for(let i=0;i<30;i++)g.tick(.02);
  assert.ok(m.walking&&step()>3);
  wound(g,0);
  assert.ok(!m.flee&&!g.goblinKing);
  assert.ok(step()<2);
  assert.deepEqual(g.floor.foes[m.ix],[guard]);
  assert.equal(g.s.xp,xp+m.xp);
  assert.equal(g.s.kills,kills+1);
  assert.ok(g.stair&&g.floor.boss&&!g.floor.cleared.includes(m.ix));
});

test('Flight resumes from the saved pose, reroutes around props and repairs a corrupt destination',()=>{
  for(const [x,y] of [[44,19],[52,10.5],[50,10.5],[48,23],[41,16],[55,16]]){
    const g=lair(()=>.6),m=g.goblinKing;
    Object.assign(g.p,{x:48,y:27});
    Object.assign(m,{x,y});
    wound(g,7);
    for(let i=0;i<32;i++)g.tick(.02);
    const {remaining}=m.flee;
    m.flee.x=1000;
    const h=reload(g),king=h.goblinKing;
    assert.equal(king.flee.x,48);
    assert.equal(king.flee.remaining,remaining);
    assert.equal(king.y,m.y);
    for(let i=0;i<320&&king.flee;i++)h.tick(.02);
    assert.ok(king.cornered&&king.y<9.2,'Route from '+x+', '+y);
  }
});

test('The fleeing King reports a visible attacker to his guard behind a pillar',()=>{
  const g=lair(()=>.6),m=g.goblinKing,guard=g.floor.foes[m.ix][1];
  g.alert(m.ix);
  guard.last={x:44,y:11};
  Object.assign(g.p,{x:45.5,y:20.75});
  assert(g.world.free(g.p.x,g.p.y,.35)&&g.world.clear(m,g.p)&&!g.world.clear(guard,g.p));
  wound(g,7);
  assert(g.fx.morale.escort);
  const y=guard.y;
  g.p.x+=.1;
  g.enemyStep(guard,.02);
  assert.deepEqual(guard.last,{x:45.5,y:20.75});
  assert(guard.y>y);
});

test('The King cannot report Macar through the north pillar',()=>{
  const g=lair(()=>.6),m=g.goblinKing,guard=g.floor.foes[m.ix][1];
  g.alert(m.ix);
  const reported={x:g.p.x,y:g.p.y};
  Object.assign(g.p,{x:44,y:10.5});
  assert(g.world.free(g.p.x,g.p.y,.35)&&!g.world.clear(m,g.p)&&!g.world.clear(guard,g.p));
  wound(g,7);
  assert(g.fx.morale.escort);
  assert.deepEqual(guard.last,reported);
});

for(const xPos of [45,45.25,45.5])for(const hz of [30,60,144])test('The escort rounds the south brazier at '+hz+' Hz, x='+xPos,()=>{
  const g=lair(()=>.6),m=g.goblinKing,guard=g.floor.foes[m.ix][1];
  Object.assign(g.p,{x:xPos,y:20.75});
  wound(g,7);
  for(let i=0;i<4*hz&&!guard.wind;i++){
    const {x,y}=guard;
    g.tick(1/hz);
    assert(g.world.free(guard.x,guard.y,.35));
    assert(dist(guard,{x,y})<=3.25/hz+1e-9);
  }
  assert(guard.wind>0);
});
