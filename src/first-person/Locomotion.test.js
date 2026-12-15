'use strict';
const assert=require('node:assert/strict');
require('../campaign/CampaignTable');
require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');
global.Chambers=require('./Chambers');
const {Expedition,locomotion,turnTowards,angle}=require('./Underworld');
const near=(actual,expected,message)=>assert(Math.abs(actual-expected)<1e-8,message||`${actual} != ${expected}`);

// Cardinal travel agrees with the renderer's (sin(yaw), -cos(yaw)) forward.
for(const [x,y,yaw] of [[0,-1,0],[1,0,Math.PI/2],[0,1,Math.PI],[-1,0,-Math.PI/2]]){
  const actor={x,y};locomotion(actor,0,0,.1);
  near(actor.yaw,yaw);near(actor.travelled,1);near(actor.moveForward,1);near(actor.moveSide,0);
}
near(turnTowards(Math.PI-.05,-Math.PI+.05,.01,6),-Math.PI+.01,'wrap follows shortest arc');
near(turnTowards(0,Math.PI/2,0),0,'zero-time update preserves orientation');
near(turnTowards(0,Math.PI/2,-1),0,'negative elapsed time never rotates');
let yaw=0;for(let i=0;i<10;i++)yaw=turnTowards(yaw,2,.01,6);
near(yaw,turnTowards(0,2,.1,6),'fixed target turning is independent of step subdivision');

// Combat footwork preserves aim and records signed local movement.
for(const [x,y,forward,side] of [[0,1,-1,0],[1,0,0,1],[-1,0,0,-1]]){
  const actor={x,y,yaw:0};locomotion(actor,0,0,.1,0);
  near(actor.yaw,0);near(actor.moveForward,forward);near(actor.moveSide,side);
}
const blocked={x:0,y:0,yaw:1,travelled:3};locomotion(blocked,0,0,.1);
assert.equal(blocked.walking,false);near(blocked.travelled,3);near(blocked.yaw,1);

function encounter(){
  const g=Object.create(Expedition.prototype);
  Object.assign(g,{p:{x:6,y:-6},time:0,s:{},timers:{},fx:{},rng:()=>.5,
    world:{clear:()=>true,free:()=>true}});
  const m={x:0,y:0,sx:0,sy:0,size:1.95,key:'goblin',hp:10,phase:0,
    mode:'chase',yaw:Math.PI/2,cd:2,flash:0,hits:0};
  g.mobs=[m];return {g,m};
}
// A collision resolving only X must turn east even when the requested path
// and player bearing point northeast. This failed when chase tracked the player.
{
  const {g,m}=encounter();g.slide=(actor,dx)=>{actor.x+=dx;};
  g.think(m,.1);assert(m.walking);near(m.yaw,Math.PI/2);near(m.moveForward,1);
}
// Deliberate backstep/strafe keeps the target in front rather than turning away.
{
  const {g,m}=encounter();g.p={x:0,y:-1.8};m.yaw=0;m.resetStep=.4;m.hits=1;
  g.think(m,.1);near(m.yaw,0);assert(m.moveSide>0);assert(m.moveForward<0);
}
// Attack telegraphs and recovery retain their committed orientation.
for(const phase of ['wind','recovery']){
  const {g,m}=encounter();m[phase]=.4;m.aim=m.yaw=.2;m.duration=.6;
  g.think(m,.1);near(m.yaw,.2);near(m.x,0);near(m.y,0);assert.equal(m.walking,false);
}
// A new close-range attack waits for a bounded turn instead of snapping 180°.
{
  const {g,m}=encounter();g.p={x:0,y:-1.8};m.yaw=Math.PI;m.cd=0;
  g.think(m,.05);near(Math.abs(angle(m.yaw-Math.PI)),.35);assert(!m.wind);
  for(let i=0;i<10&&!m.wind;i++)g.think(m,.05);
  assert(m.wind>0);near(m.yaw,0);near(m.aim,0);
}
require('./Figures');
{
  const base={art:'goblin',walking:true,travelled:.2,moveSide:0};
  const forward=global.MacarFigures.pose({...base,moveForward:1},0,false);
  const reverse=global.MacarFigures.pose({...base,moveForward:-1},0,false);
  const side=global.MacarFigures.pose({...base,moveForward:0,moveSide:1},0,false);
  near(forward.joints[7][0],-reverse.joints[7][0],'backsteps reverse leg pitch');
  near(side.joints[7][0],0,'strafe avoids forward leg swing');
  assert(Math.abs(side.joints[7][2])>.1,'strafe shifts legs laterally');
  near(side.joints[7][2],-side.joints[8][2]);
  const rest=global.MacarFigures.pose({...base,walking:false,moveSide:1},0,false);
  near(rest.joints[7][0],0);near(rest.joints[7][2],0,'blocked actor keeps feet planted');
}

console.log('NPC locomotion: cardinal direction, collision slides, combat footwork, bounded turning and committed poses passed');
