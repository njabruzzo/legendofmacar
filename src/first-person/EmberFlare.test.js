'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function lair(rng=()=>.5){
  const g=new Expedition(book,null,rng);
  for(let n=2;n<=6;n++){g.floor.lever=true;g.travel(n);}
  const boss=g.emberLord;g.s.ix=boss.ix;
  Object.assign(g.p,{x:boss.x,y:boss.y+1.1,yaw:0});
  g.guidance();
  return g;
}
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
const escort=g=>g.mobs.find(m=>m.ix===g.emberLord.ix&&m.key==='salamander');
function advance(g,count,hz=50,input={}){
  for(let i=0;i<count;i++)g.tick(1/hz,input);
}
function wound(g,hp){
  const m=g.emberLord,amount=m.hp-hp;
  g.alert(m.ix);
  m.hp=hp;
  g.recoil(m,g.p,amount);
  g.cleanup();
}

for(const hz of [30,50,60,120])test('One stationary flare with a walkable escape at '+hz+' Hz',()=>{
  for(const side of [-1,0,1]){
    const g=lair(),m=g.emberLord,hero=g.s.party[0],hp=hero.hp;
    wound(g,18);
    assert.equal(g.emberFlare,null);
    wound(g,17);
    assert.ok(g.fx.flareCast&&g.flareDanger);
    assert.equal(g.emberFlare.remaining,1.3);
    advance(g,hz*.8,hz);
    advance(g,hz*.5-1,hz,{side});
    assert.equal(hero.hp,hp);
    assert.equal(m.x,m.sx);
    assert.equal(m.y,m.sy);
    g.tick(1/hz,{side});
    assert.ok(g.fx.flareImpact&&!g.emberFlare);
    assert.equal(hero.hp,hp-(side?0:10));
    assert.equal(m.hp,17);
    advance(g,Math.ceil(hz*.4),hz);
    assert.equal(g.flareImpact,null);
    wound(g,16);
    assert.equal(g.emberFlare,null);
  }
});

test('A successful breath save halves the same 2d8 burst',()=>{
  const g=lair();
  wound(g,17);
  advance(g,64);
  const rolls=[.5,.5,.56]; // 5 + 5 damage, then d20 = 12 at F7.
  g.rng=()=>rolls.shift()??.5;
  g.tick(.02);
  assert.equal(g.fx.hurt,5);
  assert.match(g.s.log[0],/Breath save 12 vs 12/);
});

test('Pool edges protect Macar from the Lord alone, without giving free guard charges',()=>{
  const g=lair(()=>.99),m=g.emberLord,a=escort(g);
  const p=g.pool;
  assert.equal(g.area.pool,p);
  for(const x of [-1,1])for(const y of [-1,1]){
    Object.assign(g.p,{x:p.x+x,y:p.y+y});
    assert.ok(g.quenched&&g.world.free(g.p.x,g.p.y));
    assert.equal(g.world.floorAt(g.p.x,g.p.y),g.area.z);
  }
  g.s.focus=0;
  const hero=g.s.party[0],hp=hero.hp;
  assert.equal(g.receive(m),'ward');
  assert.ok(g.fx.quench);
  assert.equal(hero.hp,hp);
  assert.equal(g.s.focus,0);
  assert.equal(g.receive(a),'hit');
  assert.ok(hero.hp<hp);
  g.p.x+=.001;
  assert.ok(!g.quenched);
  assert.equal(g.receive(m),'hit');
});

test('A projectile already released by the Lord is quenched even after he falls',()=>{
  const g=lair(()=>.99),m=g.emberLord,hp=g.s.party[0].hp;
  Object.assign(g.p,{x:g.pool.x,y:g.pool.y});
  m.aim=bearing(m,g.p);
  g.launch(m,0);
  wound(g,0);
  assert.equal(g.incoming(),null);
  for(let i=0;i<80&&g.shots.length;i++)g.tick(.02);
  assert.ok(g.fx.quench);
  assert.equal(g.shots.length,0);
  assert.equal(g.s.party[0].hp,hp);
});

test('Macar and the salamander can cross the pool. The Lord cannot step or leap across it',()=>{
  const g=lair(),m=g.emberLord,a=escort(g),p=g.pool;
  Object.assign(m,{x:p.x+2,y:p.y});
  g.slide(m,-4,0,.35);
  assert.equal(m.x,p.x+2);
  for(let i=0;i<100;i++)g.slide(m,-.07,0,.35);
  assert.ok(m.x>=p.x+1.35);
  for(const actor of [g.p,a]){
    Object.assign(actor,{x:p.x,y:p.y-1.6});
    for(let i=0;i<32;i++)g.slide(actor,0,.1,.29);
    assert.ok(actor.y>p.y+1.5);
  }
});

test('A pre-pool save moves only the overlapping Lord to dry land',()=>{
  const g=lair(),m=g.emberLord,p=g.pool;
  Object.assign(m,{x:p.x,y:p.y,hp:43});
  Object.assign(g.p,{x:p.x+.5,y:p.y});
  const h=reload(g),lord=h.emberLord;
  assert.ok(h.quenched&&!h.inPool(lord));
  assert.ok(dist(lord,h.p)>.61&&h.world.free(lord.x,lord.y,.35));
  assert.ok(!h.crossesPool(lord,lord.x,lord.y,.35));
  assert.equal(lord.hp,43);
  assert.equal(lord.xp,m.xp);
  assert.equal(h.floor.foes[m.ix].length,2);
});

test('The pool, exact rim and dodge avoid damage, including a split impact frame',()=>{
  for(const choice of ['pool','rim','dodge']){
    const g=lair(),m=g.emberLord;
    if(choice==='pool'){
      Object.assign(m,{x:g.pool.x+1.6,y:g.pool.y});
      Object.assign(g.p,{x:g.pool.x,y:g.pool.y});
    }
    if(choice==='rim')g.p.y=m.y+2;
    wound(g,17);
    advance(g,64);
    if(choice==='dodge')g.command('dodge',{side:0,forward:-1});
    g.tick(.05);
    assert.ok(g.fx.flareImpact&&!g.fx.hurt);
    assert.equal(!!g.fx.quench,choice==='pool');
    assert.ok(Math.abs(g.flareImpact.remaining-.29)<1e-9);
  }
});

test('A late reload restores escape time or an active Orbo shield and never replays the burst',()=>{
  for(const shield of [false,true]){
    const g=lair();
    wound(g,17);
    advance(g,64);
    if(shield){
      g.s.party[3].up=true;
      g.command('power',3);
    }else g.emberFlare.radius=120;
    const h=reload(g);
    assert.equal(h.emberFlare.radius,2);
    if(shield){
      assert.ok(h.timers.shield>0&&h.emberFlare.remaining<.03);
      h.tick(.02);
    }else{
      assert.equal(h.emberFlare.remaining,.8);
      advance(h,40,50,{side:1});
    }
    assert.ok(h.fx.flareImpact&&!h.fx.hurt);
    const after=reload(h);
    wound(after,9);
    assert.equal(after.emberFlare,null);
  }
});

test('A lethal hit bypasses or cancels the flare and awards the boss once',()=>{
  for(const charging of [false,true]){
    const g=lair(),m=g.emberLord,xp=g.s.xp;
    if(charging)wound(g,17);
    wound(g,0);
    assert.ok(!g.emberLord&&!m.flare&&!g.emberFlare);
    advance(g,65);
    assert.ok(!g.fx.flareImpact);
    assert.equal(g.s.xp,xp+m.xp);
    assert.equal(reload(g).emberLord,null);
  }
});

test('Brazier cover shields a nearby fighter, and exposed kin take their own breath saves',()=>{
  const g=lair(),m=g.emberLord;
  Object.assign(m,{x:13.65,y:2.74});
  Object.assign(g.p,{x:11.95,y:2.74});
  assert.ok(g.world.free(m.x,m.y,.35)&&g.world.free(g.p.x,g.p.y));
  assert.ok(dist(m,g.p)<2);
  wound(g,9);
  assert.equal(g.flareDanger,false);
  g.company=[{ally:1,x:14,y:2.74},{ally:2,x:16,y:2.74}];
  Object.assign(g.s.party[1],{up:true,hp:3});
  Object.assign(g.s.party[2],{up:true,hp:10});
  g.flareStep(1.3,{evade:0,shield:0});
  assert.equal(g.s.party[1].hp,0);
  assert.equal(g.s.party[2].hp,10);
  assert.ok(g.fx.partyFlare);
  assert.equal(g.fx.hurt,3);
});

test('Malformed charge time cannot lock the Lord or force damage during load',()=>{
  const g=lair();
  wound(g,17);
  g.emberFlare.remaining='invalid';
  const h=reload(g);
  assert.equal(h.emberFlare,null);
  advance(h,50);
  assert.ok(h.emberLord.wind>0);
  assert.ok(!h.fx.flareImpact);
});

for(const direction of [-1,1])for(const ms of [5,15]){
  test('Ember bolt checks the pool at '+ms+' ms while '+(direction===1?'leaving':'entering'),()=>{
    for(const hz of [30,60,120,240]){
      const g=lair(()=>.99),owner=g.emberLord;
      const edge=g.pool.x+g.pool.half;
      const velocity=direction*3.62,at=ms/1000;
      Object.assign(g.p,{x:edge-velocity*.01,y:g.pool.y,yaw:0});
      g.mobs=[];
      g.shots=[{x:g.p.x+velocity*at,y:g.p.y-.52-5.5*at,z:1,vx:0,vy:5.5,life:1,owner}];
      const receive=g.receive.bind(g);
      let contact;
      g.receive=(m,r,source,t,...rest)=>{
        contact=g.time-1/hz+t;
        return receive(m,r,source,t,...rest);
      };
      for(let i=0;i<Math.ceil(hz*.02)&&g.shots.length;i++)g.tick(1/hz,{side:direction});
      assert(Math.abs(contact-at)<1e-8,'contact at '+contact);
      assert.equal(!!g.fx.quench,velocity*(at-.01)<0,hz+' Hz');
    }
  });
}
