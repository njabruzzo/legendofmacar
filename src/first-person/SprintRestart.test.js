'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,strikeCost}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');


for(const hz of [30,60,120])for(const vigor of [0,3]){
  test('Held sprint recovers a usable stride after exhaustion at '+hz+' Hz, vigor='+vigor,()=>{
    const g=new Expedition(book,null,()=>.5);
    g.mobs=[];
    g.s.talents.vigor=vigor;
    g.p.stamina=0;
    let frames=0;
    for(let i=0;i<hz;i++){
      const before=g.p.stamina;
      g.tick(1/hz,{forward:1,run:true});
      if(!g.running){
        if(frames)break;
        continue;
      }
      if(!frames)assert(before>=strikeCost);
      frames++;
    }
    assert(frames>=hz*.5);
  });
}