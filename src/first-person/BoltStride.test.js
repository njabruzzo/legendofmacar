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
