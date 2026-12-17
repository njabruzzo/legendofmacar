'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
global.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');

const g=new MacarWorld.Expedition(require('../campaign/maps/campaign-levels.json'),null,()=>.5);
for(let n=2;n<=6;n++){g.floor.lever=true;g.travel(n);}
const a=g.world.areas[g.emberLord.ix],pool=a.pool;
const mesh=MacarStone.build(g).batches.filter(b=>b.ix===a.ix&&b.other==null);
let bed=0;
for(const {data:v,key} of mesh){
  assert(v.every(Number.isFinite));
  for(let i=0;i<v.length;i+=24){
    const x=(v[i]+v[i+8]+v[i+16])/3,y=(v[i+1]+v[i+9]+v[i+17])/3;
    if(Math.max(Math.abs(x-pool.x),Math.abs(y-pool.y))>=pool.half-.001)continue;
    const z=(v[i+2]+v[i+10]+v[i+18])/3;
    if(z>a.z+.1)continue;
    assert.equal(key,'ashlar','No flagstones or runner cross the basin');
    assert(Math.abs(z-a.z+.19)<.001);
    bed++;
  }
}
assert(bed>=8);

const view=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const field=view.slice(view.indexOf('  function poolSurface('),view.indexOf('  function gazeField('));
const draw=new Function('g','point','quad','card','t',field+
  'poolSurface(g,quad,card,t);flareField(g,g.emberFlare||g.flareImpact,quad,card,t);');
function render(t){
  const quads=[],cards=[];
  draw(g,MacarStone.point,(...q)=>quads.push(q),(...c)=>cards.push(c),t);
  assert((quads.length+cards.length)*2<=360);
  for(const [,p] of cards)assert(Number.isFinite(p.x+p.y));
  for(const q of quads)assert(q.slice(1,5).flat().every(Number.isFinite));
  return {quads,cards};
}
g.prepareFlare(g.emberLord,.73);
const mark=g.emberFlare,frame=render(0);
assert.deepEqual(frame,render(0),'Reduced motion holds the same pose');
const water=f=>f.quads.filter(q=>q[0]==='caustics');
assert.equal(water(frame).length,2);
assert.notDeepEqual(water(frame),water(render(.3)));
for(const q of water(frame))for(const [x,y] of q.slice(1,5)){
  assert.equal(Math.abs(x-pool.x),pool.half);
  assert.equal(Math.abs(y-pool.y),pool.half);
}
const rim=f=>f.quads.filter(q=>q[0]==='plain');
assert.equal(rim(frame).length,40);
for(const q of rim(frame))for(const [x,y] of q.slice(1,3))
  assert(Math.abs(MacarWorld.dist(mark,{x,y})-mark.radius)<1e-6);
g.world.clear=(a,b)=>b.x>=a.x;
assert.equal(rim(render(0)).length,20);
mark.x=pool.x-1.6;mark.y=pool.y;
for(const q of render(0).quads.filter(q=>q[0]!=='caustics'))
  for(const [x,y] of q.slice(1,5))assert(!g.inPool({x,y}));
delete g.emberLord.flare;
g.flareImpact={...mark,duration:.32,remaining:.19};
assert(render(1).cards.some(c=>c[0]==='wildfire'));
