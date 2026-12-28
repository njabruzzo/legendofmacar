'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
globalThis.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
const book=require('../campaign/maps/campaign-levels.json');

test('The north passage keeps its plain first hall and nine distinct arrival banners',()=>{
  const g=new MacarWorld.Expedition(book,null,()=>.7);
  const colors=new Set(),cuts=new Set();
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.guard=g.floor.lever=true;g.travel(n);}
    const a=g.world.areas[0],label='Floor '+n;
    assert.equal(g.s.n,n);
    assert(a.exits[0]>=0);
    // Keep the adjoining rooms indexed for real openings, but bake just the arrival.
    const areas=g.world.areas.slice();
    areas[Symbol.iterator]=function*(){yield a;};
    const build=defer=>MacarStone.build({s:g.s,world:{areas},rooms:g.rooms},defer);
    const cloth=parts=>parts.find(b=>b.ix===0&&b.other==null&&b.key==='cloth');
    const mesh=build(true),seen=new Set([0]);
    assert.equal(mesh.visible(new Set()).length,0);
    const cold=cloth(mesh.visible(seen));
    assert.deepEqual(cold,cloth(build(false).batches),label+' changed on first sight');
    assert.strictEqual(cold,cloth(mesh.visible(seen)),label+' lost its cached batch');
    const data=cold.data;
    const hems=[new Map(),new Map()];
    for(let i=0;i<data.length;i+=8){
      const x=data[i]-a.x,y=data[i+1]-a.y,z=data[i+2]-a.z;
      if(Math.abs(y+a.size-.098)>.001)continue;
      const u=data[i+3],v=data[i+4];
      assert(Math.abs(x)>MacarWorld.gap&&Math.abs(x)<a.size,label+' cloth covers the passage');
      if(v===0&&u===0&&x<0)colors.add(data.slice(i+5,i+8).join());
      if(v!==1)continue;
      const hem=hems[Number(x>0)];
      if(hem.has(u))assert.equal(hem.get(u),z,label+' split at a fold');
      hem.set(u,z);
    }
    const hem=hems[0],levels=[...hem.values()];
    const rise=n===6 ? .12 : n===10 ? .26 : 0;
    assert(Math.abs(Math.min(...levels)-(1.49+rise*.86))<.001,label);
    if(n===1){
      assert(hems.every(h=>h.size&&[...h.values()].every(z=>Math.abs(z-1.49)<.001)),'The Deep Seam must keep its straight hem');
      continue;
    }
    assert.deepEqual(hems[0],hems[1],label+' mismatched sides');
    assert.deepEqual([...hem.keys()].sort(),[0,.25,.5,.75,1],label);
    assert.equal(hem.get(0),hem.get(1));
    assert.equal(hem.get(.25),hem.get(.75));
    assert(Math.max(...levels)<=2.351&&Math.max(...levels)>1.5,label);
    cuts.add([hem.get(0),hem.get(.25),hem.get(.5)].join());
  }
  assert.equal(colors.size,10,'Each arrival needs a distinct thread color');
  assert.equal(cuts.size,9,'Each deeper arrival needs a distinct silhouette');
});
