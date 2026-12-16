'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');

// Threat cues must agree with collision up to first contact, not the player centre.
function check(Expedition,assert){
  for(const [name,world,expected] of [
    ['clear',{free:()=>true,clear:()=>true},true],
    ['cover beyond first contact',{free:()=>true,clear:(a,b)=>b.x<2.9},true],
    ['cover on bolt path, not centre line',{free:()=>true,clear:(a,b)=>b.y>.1},false],
    ['blocked contact endpoint',{free:()=>false,clear:()=>true},false]
  ]){
    const g=Object.create(Expedition.prototype);
    const owner={x:0,y:0,aim:Math.PI/2,wind:.5,hp:5,casting:true,attack:'Cast'};
    Object.assign(g,{p:{x:3,y:.4,yaw:0},world,mobs:[owner],shots:[],s:{}});
    let hits=0;g.receive=()=>{hits++;};
    assert.equal(Boolean(g.incoming()),expected,name+' windup cue');
    owner.wind=0;
    g.shots=[{x:0,y:0,z:1,vx:5.5,vy:0,life:3,owner}];
    assert.equal(Boolean(g.incoming()),expected,name+' flight cue');
    g.projectiles(1);
    assert.equal(hits,Number(expected),name+' impact');
    assert.equal(g.shots.length,0,name+' consumed');
  }
}
check(Expedition,assert);
console.log('Projectile warning and collision paths agree');
