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
      if(!frames)assert(before+(20+4*vigor)/hz>=strikeCost-1e-9);
      frames++;
    }
    assert(frames>=hz*.5);
  });
}
for(const hz of [30,50,60,90,120,144,240])for(const vigor of [0,3]){
  test('Exhausted sprint restarts at the stamina mark at '+hz+' Hz, vigor='+vigor,()=>{
    const g=new Expedition(book,null,()=>.5);
    g.mobs=[];
    g.s.talents.vigor=vigor;
    g.p.stamina=0;
    const y=g.p.y,walk=strikeCost/(20+4*vigor),run=.7-walk;
    for(let i=0;i<hz*.7-1e-8;i++)g.tick(Math.min(1/hz,.7-i/hz),{forward:1,run:true});
    assert(Math.abs(y-g.p.y-3.62*walk-6.55*run)<1e-8);
    assert(Math.abs(g.p.stamina-(strikeCost-17*run))<1e-8);
  });
}
