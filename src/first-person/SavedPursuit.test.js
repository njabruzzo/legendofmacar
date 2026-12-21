'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition,angle}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function reload(fields){
  const game=fresh();
  game.spawn(0,['orc'],false);
  Object.assign(game.floor.foes[0][0],{x:game.p.x,y:game.p.y-3,mode:'chase'},fields);
  const g=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
  g.world.clear=()=>false;
  return [g,g.floor.foes[0][0]];
}

for(const fields of [{lost:{toString:null}},{last:{x:{toString:null},y:0}},{runeGuard:{toString:null}},{lost:-300}]){
  test('Resume an obstructed chase with damaged '+JSON.stringify(fields),()=>{
    const [g,m]=reload(fields);
    g.enemyStep(m,.02);
    assert.equal(m.lost,.02);
    assert.ok(Number.isFinite(m.x)&&Number.isFinite(m.y));
    assert.equal(m.last,undefined);
    assert.equal(m.mode,'chase');
  });
}

test('A valid last sighting and remaining search time survive reload',()=>{
  const last={x:1,y:2};
  const [g,m]=reload({last,lost:4.99});
  assert.deepEqual(m.last,last);
  g.enemyStep(m,.02);
  assert.equal(m.mode,'return');
});

for(const hz of [30,60,144,240])test('Pursuer plants at the last sighting until Macar reappears, '+hz+' Hz',()=>{
  const [g,m]=reload({yaw:0,travelled:0,cd:3});
  g.mobs=[m];
  m.last={x:m.x,y:m.y-.37};
  for(let i=0;i<hz;i++)g.enemyStep(m,1/hz);
  assert.equal(m.mode,'chase');
  assert(Math.abs(m.y-m.last.y)<1e-8);
  assert(Math.abs(m.travelled-.37)<1e-8);
  assert(!m.walking);
  assert.equal(m.moveForward,0);
  assert.equal(m.moveSide,0);
  assert(Math.abs(m.yaw)<1e-8);
  // A sighting straight ahead needs no pivot.
  Object.assign(g.p,{x:m.x,y:m.y-3});
  g.world.clear=()=>true;
  g.enemyStep(m,1/hz);
  assert(m.walking);
  assert.equal(m.lost,0);
});

for(const search of ['blocked','arrived','moving'])for(const hz of [30,60,144])test('Rear sighting during a pillar search at '+hz+' Hz, '+search,()=>{
  const blocked=search==='blocked';
  const g=fresh();
  g.spawn(0,['orc'],false);
  const m=g.floor.foes[0][0],post=g.area.posts[1];
  g.mobs=[m];
  const last={x:post.x+(blocked?-1.1:1.4),y:post.y};
  Object.assign(m,{x:post.x+3,y:post.y,mode:'chase',last,travelled:0,yaw:-Math.PI/2,cd:5,lost:0});
  Object.assign(g.p,{x:post.x-1.1,y:post.y});
  assert(g.world.free(g.p.x,g.p.y,.29)&&!g.world.clear(m,g.p));
  const moving=search==='moving';
  for(let i=0;i<hz*(moving?.3:2);i++)g.enemyStep(m,1/hz);
  assert(m.lost>0);
  assert.equal(m.walking,moving);
  if(moving)assert(m.x>last.x);
  else if(blocked)assert(m.x>post.x&&!g.world.clear(m,last));
  else assert(Math.abs(m.x-last.x)<1e-8);
  const stopped=m.x;
  g.p.x=m.x+4;
  assert(g.world.free(g.p.x,g.p.y,.29)&&g.world.clear(m,g.p));
  for(let i=0;i<hz;i++){
    const yaw=m.yaw;
    g.enemyStep(m,1/hz);
    assert(Math.abs(angle(m.yaw-yaw))<=7/hz+1e-8);
    if(!i)assert(!m.walking);
    if(m.walking)assert(m.moveForward>=-1e-8);
  }
  assert(m.x>stopped+.5);
});

test('Saving during a rear pivot preserves the turn without an extra stride',()=>{
  const [g,m]=reload({yaw:Math.PI,travelled:0,cd:3,lost:1});
  m.last={x:m.x,y:m.y};
  Object.assign(g.p,{x:m.x,y:m.y-4});
  g.world.clear=()=>true;
  g.enemyStep(m,.02);
  assert(m.pivoting&&!m.walking);
  const resumed=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
  const orc=resumed.floor.foes[0][0];
  resumed.world.clear=()=>true;
  for(let i=0;i<30;i++){
    g.enemyStep(m,.02);
    resumed.enemyStep(orc,.02);
    assert.equal(orc.walking,m.walking);
    assert(Math.abs(angle(orc.yaw-m.yaw))<1e-8);
    assert(Math.abs(orc.travelled-m.travelled)<1e-8);
  }
  assert(orc.travelled>0);
});

for(const hz of [30,60,90,120,144,240])test('A saved search ends at five seconds behind cover at '+hz+' Hz',()=>{
  const game=fresh(),post=game.area.posts[1];
  game.spawn(0,['orc'],false);
  Object.assign(game.floor.foes[0][0],{x:post.x+3,y:post.y,yaw:-Math.PI/2,mode:'idle'});
  Object.assign(game.p,{x:post.x-1.1,y:post.y});
  game.alert(0);
  game.p.y+=.3;
  const g=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
  const m=g.floor.foes[0][0];
  for(let i=1;i<5*hz;i++)g.enemyStep(m,1/hz);
  assert.equal(m.mode,'chase');
  assert.deepEqual(m.last,{x:post.x-1.1,y:post.y});
  g.enemyStep(m,1/hz);
  assert.equal(m.mode,'return');
});

for(const hz of [30,60,144])test('A restored orc without a sighting cannot track through cover at '+hz+' Hz',()=>{
  const [g,m]=reload({yaw:0,travelled:0,cd:3,lost:.1});
  const {x,y}=m;
  g.mobs=[m];
  for(let i=0;i<hz;i++){
    g.p.x=x+Math.sin(i/hz)*2;
    g.enemyStep(m,1/hz);
  }
  assert.equal(m.travelled,0);
  assert.equal(m.yaw,0);
  assert.equal(m.walking,false);
  Object.assign(g.p,{x,y:y+4});
  g.world.clear=()=>true;
  for(let i=0;i<hz;i++){
    const yaw=m.yaw;
    g.enemyStep(m,1/hz);
    assert(Math.abs(angle(m.yaw-yaw))<=7/hz+1e-8);
    if(m.walking)assert(m.moveForward>=-1e-8);
  }
  assert(m.y>y+.5);
});
