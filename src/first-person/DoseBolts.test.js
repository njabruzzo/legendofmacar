'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const hz of [30,50,60,90,120,144,240,480])test('A lethal dose respects earlier spells at '+hz+' Hz',()=>{
  for(const forward of [0,1])for(const poison of [.012,2.012])for(const contact of [0,.005,.012,.015]){
    const g=new Expedition(book,null,()=>.99);
    g.mobs=[];g.p.yaw=0;
    g.s.scout=0;
    g.s.party[0].hp=1;
    g.timers.poison=poison;
    const owner={key:'goblinShaman',name:'Shaman',damage:'1d6'};
    g.shots=[{x:g.p.x,y:g.p.y-.52-(5.5+forward*3.62)*contact,z:1,vx:0,vy:5.5,life:1,owner}];
    g.roll=()=>20;
    g.dice=()=>6;
    for(let i=0;i<hz*.05;i++)g.tick(1/hz,{forward});
    assert(g.s.dead);
    assert.equal(!!g.fx.boltImpact,contact<.012);
    assert.equal(!!g.fx.poisonDamage,contact>=.012);
    assert.equal(g.shots.length,contact<.012?0:1);
  }
});

test('A distant spell cannot move a poisoned hero past defeat',()=>{
  const g=new Expedition(book,null,()=>.99);
  g.s.party[0].hp=1;
  g.timers.poison=.012;
  const {x,y,yaw}=g.p;
  g.shots=[{x,y:y-2,z:1,vx:0,vy:5.5,life:1,owner:{}}];
  g.tick(1/30,{forward:1,turn:1});
  assert(g.s.dead);
  assert.deepEqual([g.p.x,g.p.y,g.p.yaw],[x,y,yaw]);
});

test('An early protected hit is consumed once and the next bolt advances once',()=>{
  const g=new Expedition(book,null,()=>.99);
  g.mobs=[];
  g.timers.poison=.012;
  g.timers.shield=.01;
  const {x,y}=g.p,hp=g.s.party[0].hp;
  const bolt=at=>({x,y:y-.52-5.5*at,z:1,vx:0,vy:5.5,life:1,owner:{}});
  g.shots=[bolt(.005),bolt(.05)];
  g.tick(1/30);
  assert(g.fx.block);
  assert.equal(g.s.party[0].hp,hp-2);
  assert.equal(g.shots.length,1);
  assert(Math.abs(g.shots[0].life-(1-1/30))<1e-9);
});

test('Raising Block before an early spell still earns a parry on dose frames',()=>{
  for(const hz of [30,60,120,240,480]){
    const g=new Expedition(book,null,()=>.99);
    g.mobs=[];g.p.yaw=0;g.s.focus=0;
    g.timers.poison=.012;
    const hp=g.s.party[0].hp,stamina=g.p.stamina;
    g.shots=[{x:g.p.x,y:g.p.y-.52-5.5*.005,z:1,vx:0,vy:5.5,life:1,owner:{key:'goblinShaman',damage:'1d6'}}];
    for(let i=0;i<hz*.05;i++)g.tick(1/hz,{block:true});
    assert.equal(g.s.focus,1,'Parry at '+hz+' Hz');
    assert.equal(g.s.party[0].hp,hp-2);
    assert.equal(g.p.stamina,stamina);
  }
});

test('Drow poison replaces an older dose only when the bolt lands first and the save fails',()=>{
  for(const hz of [24,30,50,60,90,120,144,240,480])for(const poison of [.012,2.012]){
    for(const forward of [-1,0,1])for(const offset of [-.005,-.001,0,.001,.005])for(const resist of [true,false]){
      const g=new Expedition(book,null,()=>.99);
      g.mobs=[];
      g.p.yaw=0;
      g.s.party[0].hp=4;
      g.timers.poison=poison;
      const {x,y}=g.p;
      const owner={key:'drowMage',name:'Mage',damage:'1d6'};
      const distance=.52+(5.5+3.62*forward)*(.012+offset);
      g.shots=[{x,y:y-distance,z:1,vx:0,vy:5.5,life:1,owner}];
      let first=true;
      g.roll=()=>{if(first){first=false;return 20;}return resist?20:1;};
      g.dice=()=>1;
      for(let i=0;i<hz/10;i++)g.tick(1/hz,{forward});
      const refreshed=offset<0&&!resist;
      const scenario=JSON.stringify({hz,poison,forward,offset,resist});
      assert.equal(g.s.party[0].hp,refreshed?2:0,scenario);
      assert.equal(!!g.s.dead,!refreshed,scenario);
      if(refreshed)assert(g.s.poisonSeconds>3.8&&g.s.poisonSeconds<=4,scenario);
    }
  }
});

test('Venom countdown starts at bolt contact and keeps the first dose deadline on reload',()=>{
  for(const hz of [30,50,60,90,120,144,240]){
    const g=new Expedition(book,null,()=>.99);
    g.mobs=[];g.p.yaw=0;g.s.scout=0;
    const owner={key:'drow',name:'Drow',damage:'1d6'};
    const contact=.007;
    g.shots=[{x:g.p.x,y:g.p.y-.52-5.5*contact,z:1,vx:0,vy:5.5,life:1,owner}];
    let first=true;
    g.roll=()=>{if(first){first=false;return 20;}return 1;};
    g.dice=()=>1;
    for(let i=0;i<hz;i++)g.tick(1/hz);
    assert(Math.abs(g.s.poisonSeconds-(3+contact))<1e-8,hz+' Hz remaining '+g.s.poisonSeconds);
    const resumed=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.99);
    resumed.mobs=[];
    const hp=resumed.s.party[0].hp;
    for(let i=0;i<hz;i++)resumed.tick(1/hz);
    assert.equal(resumed.s.party[0].hp,hp);
    resumed.tick(contact);
    assert.equal(resumed.s.party[0].hp,hp-2);
  }
});

test('A bite starts the same four-second countdown at contact',()=>{
  const g=new Expedition(book,null,()=>.99);
  g.mobs=[];g.s.scout=0;
  g.spawn(0,['spider'],false);
  const spider=g.mobs[0];
  Object.assign(spider,{x:g.p.x,y:g.p.y-1.5,wind:.007,duration:.58,
    aim:Math.PI,attack:'Sweep',mode:'chase',casting:false});
  let first=true;
  g.roll=()=>{if(first){first=false;return 20;}return 1;};
  g.dice=()=>1;
  g.tick(.02);
  assert.equal(spider.outcome,'hit');
  assert(Math.abs(g.timers.poison-3.987)<1e-9);
});
