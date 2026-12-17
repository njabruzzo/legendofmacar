'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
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
