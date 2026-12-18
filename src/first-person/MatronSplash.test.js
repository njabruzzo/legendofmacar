'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const [rune,name] of [[0,'Rune strike'],[2,'Deadeye']])for(const airborne of [true,false]){
  test(name+(airborne?' skips the suspended Matron without losing a hit':' can hit the Matron again after lightning'),()=>{
    const g=new Expedition(book,null,()=>.5);
    for(let n=2;n<=5;n++){g.floor.lever=true;g.travel(n);}
    const matron=g.mobs.find(m=>m.key==='drowMatron');
    g.s.ix=matron.ix;
    Object.assign(g.p,{x:g.area.x,y:g.area.y+7.8});
    matron.hp=9;
    g.callGallery(matron);
    assert(g.galleryStrike);
    if(!airborne){
      g.galleryStrike.remaining=.005;
      g.tick(.005);
    }
    assert.equal(g.suspended(matron),airborne);
    // Three pursuers stand between Macar and the Matron, all within splash range.
    const guards=g.mobs.filter(m=>m.key==='drow').slice(0,3);
    guards.forEach((m,i)=>Object.assign(m,{x:matron.x+[0,1.25,-1.25][i],y:matron.y+2,hp:60,max:60,wind:.4}));
    g.face(bearing(g.p,guards[0])-g.p.yaw);
    Object.assign(g.s.party[2],{up:true,hp:26});
    g.command('power',rune);
    assert.equal(matron.hp<9,!airborne);
    const hit=airborne?[true,true,true]:[true,true,false];
    assert.deepEqual(guards.map(m=>m.hp<60),hit);
    if(rune===2)assert.deepEqual(guards.map(m=>m.wind===0),hit);
  });
}
