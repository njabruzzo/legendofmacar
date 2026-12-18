'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const [floor,origin,angle,looted,target,blocker] of [
  [1,7,2,[7,13,10],0,'toy'],
  [3,2,21,[0],6,'pixie'],
  [7,7,3,[7,10,1],0,'door'],
  [2,21,3,[14,9,2,8,17,11,25],0,'chest']
]){
  for(const hz of [50,60,120,30,40])for(const run of [false,true]){
    test('Vault route past '+blocker+' at '+hz+' Hz, running='+run,()=>{
      const g=new Expedition(book,null,()=>.5);
      for(let n=2;n<=floor;n++){
        g.floor.lever=true;
        g.command('travel',n);
      }
      g.floor.cleared=g.world.areas.map(a=>a.ix);
      g.mobs=[];
      for(const ix of looted)g.floor.open[ix]=g.floor.vaults[ix]=true;
      g.s.ix=origin;
      const pile=g.area.props.find(p=>p.name==='Bones');
      g.p.x=pile.x+1.5*Math.cos(angle*Math.PI/12);
      g.p.y=pile.y+1.5*Math.sin(angle*Math.PI/12);
      g.p.yaw=bearing(g.p,pile);
      g.refresh();
      assert.ok(g.world.free(g.p.x,g.p.y));
      assert.equal(g.nearby()?.act,'remains');
      g.command('use');
      assert.equal(g.fx.remains.ix,target);
      g.command('pin',target);
      for(let i=0;g.s.ix!==target;i++){
        assert.ok(i<45*hz,'Reach the marked room');
        const old={x:g.p.x,y:g.p.y};
        g.face(bearing(g.p,g.guide.towards)-g.p.yaw);
        g.walk(1/hz,{forward:1,run});
        assert.ok(dist(g.p,old)>.001,'Stuck in '+g.room.name+' near '+g.nearby()?.act);
      }
      assert.equal(g.floor.pin,undefined);
      assert.ok(g.items.some(o=>o.act===blocker),'The obstacle remains available');
    });
  }
}
