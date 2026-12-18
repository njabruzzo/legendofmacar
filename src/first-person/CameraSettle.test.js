'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const {pose}=require('./Maul');
const book=require('../campaign/maps/campaign-levels.json');

for(const hz of [30,60,120]){
  const g=new Expedition(book,null,()=>.5);
  for(let i=0;i<hz/2;i++)g.tick(1/hz,{forward:1});
  const peak=g.bob;
  assert(peak>.9);
  g.tick(1/hz);
  assert(g.bob>0&&g.bob<peak,'Walk eases out before the view settles');
  for(let i=1;i<hz;i++)g.tick(1/hz);
  assert.equal(g.bob,0,'Static scenery can be reused within one second at '+hz+' Hz');
  g.tick(1/hz,{side:1});
  assert(g.bob>0,'The next step restores motion immediately');
}

// Preserve the original 60 Hz response across display rates and split steps.
function grips(g,bob){
  const phase=g.pace*Math.PI/1.33;
  return pose({time:g.time,walk:Math.cos(phase*2)*bob,sway:Math.sin(phase)*bob}).grips;
}
for(const hz of [30,50,60,90,120,144,240]){
  const g=new Expedition(book,null,()=>.5);
  const advance=input=>{
    for(let i=0;i/hz<.1;i++)g.tick(Math.min(1/hz,.1-i/hz),input);
  };
  const decay=(5/6)**6;
  advance({forward:1});
  assert(Math.abs(g.bob-(1-decay))<1e-10,hz+' Hz start '+g.bob);
  const actual=grips(g,g.bob),expected=grips(g,1-decay);
  for(const [i,hand] of actual.entries()){
    assert(Math.hypot(hand.x-expected[i].x,hand.y-expected[i].y)<1e-8,hz+' Hz grip '+i);
  }
  advance({});
  assert(Math.abs(g.bob-(1-decay)*decay)<1e-10,hz+' Hz stop '+g.bob);
}

for(const hz of [30,50,60,90,120,144,240]){
  const g=new Expedition(book,null,()=>.5);
  g.mobs=[];
  g.dodge(1,0);
  for(let i=0;i/hz<.35;i++)g.tick(Math.min(1/hz,.35-i/hz));
  const expected=(1-(5/6)**(.27*60))*(5/6)**(.08*60);
  assert(Math.abs(g.bob-expected)<1e-10,hz+' Hz dodge settle '+g.bob+' expected '+expected);
}
