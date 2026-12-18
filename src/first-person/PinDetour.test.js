'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');


for(const [n,ix,sector,act] of [[2,2,11,'chest'],[4,3,5,'stair'],[7,2,5,'stair'],[8,2,5,'stair']]){
  test('Compass leads around the '+act+' on floor '+n,()=>{
    for(const hz of [30,60,120])for(const run of [false,true]){
      const g=new Expedition(book,null,()=>.5);
      for(let floor=2;floor<=n;floor++){
        g.floor.lever=true;
        g.travel(floor);
      }
      g.floor.cleared=g.rooms.map(r=>r.ix);
      g.mobs=[];
      g.s.ix=ix;
      const a=g.area,r=a.size-.6,angle=sector*Math.PI/6;
      Object.assign(g.p,{x:a.x+r*Math.cos(angle),y:a.y+r*Math.sin(angle)});
      g.refresh();
      g.command('pin',0);
      for(let i=0;g.s.ix!==0;i++){
        assert(i<45*hz);
        const {x,y}=g.p;
        g.p.yaw=bearing(g.p,g.guide.towards);
        g.walk(1/hz,{forward:1,run});
        assert(dist(g.p,{x,y})>.001);
      }
      assert.equal(g.floor.pin,undefined);
      assert(g.items.some(o=>o.ix===ix&&o.act===act));
    }
  });
}