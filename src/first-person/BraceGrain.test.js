'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
globalThis.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');

const cached={MacarWorld:{...MacarWorld}};
delete cached.MacarWorld.southBrace;
new Function('globalThis',require('node:fs').readFileSync(require.resolve('./Stonework'),'utf8'))(cached);

for(const deferred of [false,true])test('Deep Seam brace grain follows the diagonal oak, deferred='+deferred,()=>{
  const game=fresh(),room=game.world.areas[0],b=MacarWorld.southBrace;
  const plane=room.y+room.size+b.depth;
  const dx=b.right-b.left,dz=b.low-b.high,length=Math.hypot(dx,dz);
  const close=(x,y)=>Math.abs(x-y)<1e-4;
  function front(stone){
    const scene=stone.build(game,deferred);
    const batches=deferred?scene.visible(new Set([0])):scene.batches;
    const {data:v}=batches.find(o=>o.ix===0&&o.other==null&&o.key==='oak');
    const points=[];
    // The narrow sides share this edge. Only the painted face lies fully in the plane.
    for(let i=0;i<v.length;i+=24){
      if(![i,i+8,i+16].every(j=>close(v[j+1],plane)))continue;
      for(let j=i;j<i+24;j+=8){
        const x=v[j]-room.x-b.left,z=v[j+2]-room.z-b.high;
        points.push({along:(x*dx+z*dz)/length,across:(x*dz-z*dx)/length,u:v[j+3],v:v[j+4]});
      }
    }
    return points;
  }
  const points=front(MacarStone);
  assert.deepEqual(front(cached.MacarStone),points,'Legacy dimensions keep the same mapping');
  const corner=(s,t)=>points.find(p=>close(p.along,s)&&close(p.across,t));
  const a=corner(0,-b.halfWidth),end=corner(length,-b.halfWidth),edge=corner(0,b.halfWidth);
  assert.ok(a&&end&&edge&&corner(length,b.halfWidth));
  const du=(edge.u-a.u)/(2*b.halfWidth),dv=(end.v-a.v)/length;
  assert.ok(Math.abs(dv)>0&&close(a.u,end.u),'Oak grain runs along the beam');
  assert.ok(close(Math.abs(du),Math.abs(dv)),'Equal texture scale in both directions');
  for(const p of points){
    assert.ok(close(p.u,a.u+(p.across+b.halfWidth)*du));
    assert.ok(close(p.v,a.v+p.along*dv));
  }
});
