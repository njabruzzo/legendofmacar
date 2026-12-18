'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const hz of [30,50,60,120]){
  test('Forward movement slides past the south braziers at '+hz+' Hz',()=>{
    const g=new Expedition(book,null,()=>.5);
    for(let n=2;n<=9;n++){
      g.floor.lever=true;
      g.travel(n);
      const room=g.world.areas[({2:9,8:7,9:5})[n]];
      if(!room)continue;
      Object.assign(g.p,{x:room.x,y:room.y+room.size+.35,pitch:0});
      g.s.ix=room.ix;
      for(let i=0;i<5*hz;i++){
        g.p.yaw=bearing(g.p,room.tools);
        if(g.nearby()?.act==='tools')break;
        const from={x:g.p.x,y:g.p.y};
        g.walk(1/hz,{forward:1});
        assert(g.world.free(g.p.x,g.p.y));
        assert(dist(g.p,from)<=6/hz);
      }
      assert.equal(g.nearby()?.act,'tools','Floor '+n);
    }
  });
}