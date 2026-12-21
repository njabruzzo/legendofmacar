'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const hz of [30,50,60,90,120,144,240]){
  test('Pressure plate checks the full stride but only the dodge landing at '+hz+' Hz',()=>{
    for(const [offset,start,dodge,trigger] of [
      [.6795,3.62*.21,false,true],
      [.6805,3.62*.21,false,false],
      [0,1.35,true,false],
      [0,2.7,true,true]
    ]){
      const g=fresh();
      g.floor.lever=true;
      g.travel(2);
      g.s.ix=13;
      g.mobs=[];
      const plate=g.area.trap;
      Object.assign(g.p,{x:plate.x+offset,y:plate.y+start,yaw:0});
      if(dodge)g.dodge(0,1);
      for(let i=0;i<.42*hz;i++)g.tick(1/hz,dodge?{}:{forward:1});
      assert.equal(!!g.floor.traps[13],trigger,'offset '+offset+', start '+start);
    }
  });
}
