'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const rig=new Function('quad','p','renderer',source.slice(source.indexOf('    function fighter('),
  source.indexOf('    for(const m of g.corpses'))+';return fighter;');

// Preserve the actual final heading in a frontal kill. The knockback
// direction points away from Macar, exactly opposite the skeleton's face.
const g=new Expedition(book,null,()=>.985);
const enemy=g.mobs.find(m=>m.key==='fangedSkeleton');
g.s.ix=enemy.ix;
Object.assign(g.p,{x:enemy.x,y:enemy.y+1.8,yaw:0});
for(let i=0;i<120&&!enemy.hits;i++)g.tick(.02);
assert.equal(enemy.outcome,'hit');
for(let i=0;i<120&&enemy.hp>0;i++)g.tick(.02,{attack:true});
const body=g.corpses.find(a=>a.key===enemy.key);
assert(body&&body.fallenAt===g.time);
assert(Math.cos(body.yaw-body.fallDir)<-.99);
const loaded=new Expedition(book,JSON.parse(JSON.stringify(g.s))).corpses.find(a=>a.key===body.key);
assert.equal(loaded.yaw,enemy.yaw);
assert(loaded.fallenAt<-.72);
for(const soft of [true,false]){
  function mesh(actor,fall){
    const points=[];
    const fighter=rig((_,a,b,c,d)=>points.push(...a,...b,...c,...d),g.p,{soft});
    fighter(actor,0,fall);
    return points;
  }
  const alive=mesh(enemy,0),start=mesh(body,0);
  for(let i=0;i<alive.length;i+=3){
    assert(Math.hypot(alive[i]-start[i],alive[i+1]-start[i+1])<1e-8,'No horizontal snap on death');
  }
  assert.deepEqual(mesh(loaded,Math.PI/2),mesh(body,Math.PI/2));
  for(let i=0;i<=32;i++){
    const vertices=mesh(body,Math.PI*i/64);
    let floor=Infinity,furthest=Infinity;
    for(let j=2;j<vertices.length;j+=3){
      floor=Math.min(floor,vertices[j]);
      furthest=Math.min(furthest,vertices[j-1]);
    }
    assert(floor>=-1e-7&&floor<.0001,'Backward collapse stays grounded');
    if(i===32)assert(furthest<body.y-1.5,'Frontal kill falls away from the player');
  }
  const legacy={...body,yaw:undefined};
  assert.deepEqual(mesh(legacy,Math.PI/2),mesh({...legacy,yaw:legacy.fallDir},Math.PI/2));
}
