'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const hz of [30,60,120,240])test('A grazing bolt meets the moving player at the same time at '+hz+' Hz',()=>{
  const g=fresh();
  g.mobs=[];
  g.p.yaw=0;
  const {x,y}=g.p;
  g.shots=[{x:x-.4,y:y-.336,z:1,vx:0,vy:5.5,life:1,owner:{}}];
  const hits=[];
  g.receive=(owner,ranged,source,t)=>hits.push(g.time-1/hz+t);
  for(let i=0;i<hz/5;i++)g.tick(1/hz,{side:1});
  assert.equal(hits.length,1);
  // First root of (.4 + 3.62t)^2 + (.336 - 5.5t)^2 = .52^2.
  assert(Math.abs(hits[0]-.0039772551364987)<1e-9,hits[0]);
});

for(const release of [0,.005,.015])test('Bolt released at '+release+' meets the stride after a lateral dodge',()=>{
  const g=fresh(),dt=1/30;
  g.mobs=[];
  g.p.yaw=0;
  g.dash={x:1,y:0};
  g.timers.evade=.01;
  // Travel right for ten milliseconds, then walk forward for ten more
  // before meeting the bolt. No part of its path precedes release.
  const x=g.p.x+.1,y=g.p.y-.52-3.62*.01-5.5*(.02-release);
  g.shots=[{x,y,z:1,vx:0,vy:5.5,life:1,owner:{},firstStep:dt-release}];
  const hits=[];
  g.receive=(owner,ranged,source,t)=>hits.push(t);
  g.tick(dt,{forward:1});
  assert.equal(hits.length,1);
  assert(Math.abs(hits[0]-.02)<1e-9,hits[0]);
});

for(const hz of [30,60,120,240])test('A turn after spell contact cannot change the guard arc at '+hz+' Hz',()=>{
  for(const [yaw,turn,blocked] of [[1.4,1,false],[1.34,-1,true]]){
    const g=fresh();
    g.mobs=[];
    g.p.yaw=0;
    const dx=Math.sin(yaw),dy=-Math.cos(yaw),d=.52+5.5*.005;
    g.roll=()=>1;
    g.rng=()=>.99;
    const owner={key:'shaman',name:'Shaman'};
    g.shots=[{x:g.p.x+dx*d,y:g.p.y+dy*d,z:1,vx:-dx*5.5,vy:-dy*5.5,life:1,owner}];
    for(let i=0;i<3&&g.shots.length;i++)g.tick(1/hz,{turn,block:true});
    assert.equal(g.shots.length,0);
    assert.equal(!!g.fx.block,blocked);
  }
});

for(const hz of [30,60,120,240,480])test('Releasing movement keeps the dodge deadline at '+hz+' Hz',()=>{
  for(const contact of [.009,.011]){
    const g=fresh();
    g.mobs=[];
    g.dash={x:1,y:0};
    g.timers.evade=.01;
    // Macar moves sideways at 10 m/s for 10 ms, then stands still.
    // Place a bolt on the contact circle just before or after that stop.
    const gap=.3-10*Math.min(contact,.01);
    const y=g.p.y-Math.sqrt(.52**2-gap**2)-5.5*contact;
    const owner={key:'goblinShaman',name:'Shaman',damage:'1d6'};
    g.shots=[{x:g.p.x+.3,y,z:1,vx:0,vy:5.5,life:1,owner}];
    g.roll=()=>20;
    g.rng=()=>.99;
    g.dice=()=>6;
    const hp=g.s.party[0].hp;
    const times=[],receive=g.receive.bind(g);
    g.receive=(foe,ranged,source,contactTime,defense)=>{
      times.push(g.time-1/hz+contactTime);
      return receive(foe,ranged,source,contactTime,defense);
    };
    for(let i=0;i<hz*.05;i++)g.tick(1/hz,{});
    assert.equal(times.length,1);
    assert(Math.abs(times[0]-contact)<1e-9,'Contact at '+times[0]+' instead of '+contact);
    assert.equal(g.s.party[0].hp<hp,contact>.01);
  }
});
