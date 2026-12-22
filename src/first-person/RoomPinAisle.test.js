'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const ix of [4,12,16])for(const run of [false,true]){
  test('Follow the entrance pin from room '+ix+' on floor I, run='+run,()=>{
    for(const hz of [30,60,144]){
      const g=new Expedition(book,null,()=>.5);
      g.s.ix=ix;
      const a=g.area;
      // Behind the northeast barrels or the western forge brazier.
      const side=ix===16?-1:1;
      Object.assign(g.p,{x:a.x+side*4,y:a.y-side*5});
      assert(g.world.free(g.p.x,g.p.y,.29));
      assert.equal(g.world.cell(g.p.x,g.p.y).ix,ix);
      g.command('pin',0);
      assert.equal(g.floor.pin,0);
      for(let i=0;i<20*hz&&g.s.ix!==0;i++){
        g.p.yaw=bearing(g.p,g.guide.towards);
        g.walk(1/hz,{forward:1,run});
      }
      assert.equal(g.s.ix,0,'Stalled in '+g.room.name+' at '+hz+' Hz');
      assert.equal(g.floor.pin,undefined);
      assert.equal(g.guide.goal.act,'pordoom');
    }
  });
}
