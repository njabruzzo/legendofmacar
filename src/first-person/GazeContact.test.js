'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const [protection,side,dodge] of [
  ['shield',1],['shield',-1],['armor',1],['armor',-1],['shield',1,true]
]){
  const move=dodge?'reversing after a dodge':side===1?'leaving the cone':'entering the cone';
  test(protection+' checks the gaze at ray contact while '+move,()=>{
    for(const hz of [30,50,60,100,120,144,240]){
      // A roll of 7 plus the Eye's 9 hits base AC 16 but misses plate.
      const g=new Expedition(book,null,()=>protection==='shield' ? .999 : .31);
      for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
      const m=g.tyrant;
      g.s.ix=m.ix;
      Object.assign(g.p,{x:m.x,y:m.y+2,yaw:0});
      g.alert(m.ix);
      g.s.scout=0;
      if(protection==='shield'){
        g.s.party[3].up=true;
        g.timers.shield=3;
      }else g.s.armor='plate';
      // The ray hits at 5 ms, before the walking stride crosses the 45° edge.
      // A left dodge can also carry Macar inside for just the impact.
      if(dodge){
        g.p.x+=2.02;
        g.dash={x:-1,y:0};
        g.timers.evade=.004;
      }else g.p.x+=2-side*.05;
      const x=dodge?1.98+3.62*.001:g.p.x-m.x+side*3.62*.005;
      const d=Math.hypot(x,2);
      const ux=x/d,uy=2/d,travel=d-.52-5.5*.005;
      g.shots.push({owner:m,x:m.x+ux*travel,y:m.y+uy*travel,z:1,
        vx:ux*5.5,vy:uy*5.5,life:3-travel/5.5});
      const hp=g.s.party[0].hp;
      assert.equal(g.suppressed,!dodge&&side===1);
      for(let i=0;i<Math.ceil(hz*.05);i++)g.tick(1/hz,{side});
      assert.equal(g.shots.length,0);
      assert.equal(g.suppressed,side===-1);
      assert.equal(g.s.party[0].hp<hp,side===1,hz+' Hz');
    }
  });
}
