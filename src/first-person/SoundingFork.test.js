'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
global.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
const {Expedition,forkAnchor}=MacarWorld;
const g=new Expedition(require('../campaign/maps/campaign-levels.json'),null,()=>.6);
const pillar=o=>o.name==='Column_Broken';
const triangles=parts=>parts.reduce((n,b)=>n+b.data.length/24,0);
const shaftTriangles=MacarModels.Column_Broken[2].length/4;
let count=0;
for(let n=1;n<=10;n++){
  if(n>1){g.floor.lever=true;g.travel(n);}
  const mesh=MacarStone.build(g);
  // Remove only the shafts for the control. Their Rock mesh is accounted for separately.
  const areas=g.world.areas.map(a=>({...a,props:a.props.filter(o=>!pillar(o))}));
  const control=MacarStone.build({s:g.s,rooms:g.rooms,world:{...g.world,areas}});
  const rooms=g.world.areas.filter(a=>a.props.some(pillar));
  assert(rooms.length>0);
  for(const a of rooms){
    const item=a.props.find(pillar),anchor=forkAnchor(item),tag='Floor '+n+' room '+a.ix;
    const shell=b=>b.ix===a.ix&&b.other==null;
    const actual=mesh.batches.filter(shell),base=control.batches.filter(shell);
    const added=triangles(actual)-triangles(base)-shaftTriangles;
    assert(added>0&&added<=100,tag+' fork triangle budget: '+added);
    const metal=actual.find(b=>b.key==='gold');
    assert(metal&&!metal.seal,tag+' must remain after room search');
    const v=metal.data;
    assert(v.every(Number.isFinite),tag+' has nonfinite vertices');
    // The two tips should straddle the same point used for aiming.
    const tips=[];
    for(let i=0;i<v.length;i+=8){
      const dx=(v[i]-anchor.x)/item.h,dy=(v[i+1]-anchor.y)/item.h;
      const height=(v[i+2]-a.z)/item.h;
      if(height<1.45||Math.hypot(dx,dy)>.22)continue;
      assert(Math.abs(dx*Math.cos(item.angle)+dy*Math.sin(item.angle))<.02,tag);
      tips.push(dy*Math.cos(item.angle)-dx*Math.sin(item.angle));
    }
    assert(tips.length&&Math.min(...tips)<-.1&&Math.max(...tips)>.1,tag+' missing fork tips');
    assert(Math.abs(Math.max(...tips)+Math.min(...tips))<.01,tag+' off-centre fork');
    count++;
  }
  if(n===1){
    g.floor.searched=g.rooms.map(r=>r.ix);
    const after=MacarStone.build(g);
    for(const a of rooms){
      const fork=b=>b.ix===a.ix&&b.other==null&&b.key==='gold';
      assert.deepEqual(after.batches.find(fork),mesh.batches.find(fork));
    }
  }
}
console.log(count+' sounding forks checked for alignment and static mesh cost');
