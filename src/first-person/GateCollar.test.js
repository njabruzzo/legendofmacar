'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
globalThis.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');

for(const deferred of [false,true])test('Both gate posts keep the iron diamonds between contrasting rims, deferred='+deferred,()=>{
  const g=fresh(),a=g.world.areas[0],scene=MacarStone.build(g,deferred);
  const batches=deferred?scene.visible(new Set([0])):scene.batches;
  const {data:v}=batches.find(o=>o.ix===0&&o.other==null&&o.key==='iron');
  const close=(x,y)=>Math.abs(x-y)<1e-5,wall=a.y+a.size;
  for(const side of [-1,1])for(const h of [.28,1.04,2.94,3.47]){
    const x=a.x+side*1.37,z=a.z+h,bands=new Map();
    const raised=side===-1&&h===3.47,plane=wall-(raised?.165:.16);
    if(raised){
      // Intersect the oak at the centre of the overlapping collar.
      const {data:w}=batches.find(o=>o.ix===0&&o.other==null&&o.key==='oak');
      let nearest=Infinity;
      for(let i=0;i<w.length;i+=24){
        const tri=[i,i+8,i+16];
        if(!tri.every(j=>close(w[j+1],w[i+1])&&Math.abs(w[j+1]-wall)<.4))continue;
        const signs=tri.map((j,n)=>{
          const k=tri[(n+1)%3];
          return (w[k]-w[j])*(z+.08-w[j+2])-(w[k+2]-w[j+2])*(x-w[j]);
        });
        if(signs.every(t=>t>=0)||signs.every(t=>t<=0))nearest=Math.min(nearest,w[i+1]);
      }
      assert.ok(close(nearest-plane,.005),'Iron clears the long lintel by five millimetres');
      // Each return must share both corners of its front edge.
      const edges=new Set();
      for(let i=0;i<v.length;i+=24){
        const tri=[i,i+8,i+16],front=tri.filter(j=>close(v[j+1],plane));
        if(front.length!==2||!tri.some(j=>v[j+1]>wall))continue;
        if(!front.every(j=>close(Math.abs(v[j]-x),.19)&&close(Math.abs(v[j+2]-z-.08),.08)))continue;
        const [p,q]=front;
        if(close(v[p],v[q])&&!close(v[p+2],v[q+2]))edges.add(v[p]<x?'left':'right');
        if(close(v[p+2],v[q+2])&&!close(v[p],v[q]))edges.add(v[p+2]<z+.08?'bottom':'top');
      }
      assert.equal(edges.size,4,'All four sides meet the raised face');
    }
    for(let i=0;i<v.length;i+=24){
      const tri=[i,i+8,i+16];
      if(!tri.every(j=>close(v[j+1],plane)&&Math.abs(v[j]-x)<.2&&Math.abs(v[j+2]-z-.08)<.09))continue;
      const bottom=Math.min(...tri.map(j=>v[j+2]));
      if(!bands.has(bottom))bands.set(bottom,[]);
      bands.get(bottom).push(...tri);
    }
    const rows=[...bands.keys()].sort((p,q)=>p-q);
    assert.equal(rows.length,3,'Separate upper and lower rims');
    assert.ok(close(rows[0],z)&&rows[1]<z+.04&&rows[2]>z+.12);
    for(const [k,bottom] of rows.entries()){
      const top=rows[k+1]??z+.16,points=bands.get(bottom);
      assert.equal(points.length,6);
      for(const u of [0,1])for(const height of [bottom,top]){
        const j=points.find(i=>close(v[i],x-.19+.38*u)&&close(v[i+2],height));
        assert.ok(j!==undefined,'Full-width collar strip');
        assert.ok(close(v[j+3],u)&&close(v[j+4],1-(height-z)/.16),'One continuous iron tile');
        // At a shared seam the light bake is identical on both strips.
        if(k>0&&height===bottom){
          const prev=bands.get(rows[k-1]).find(i=>close(v[i],v[j])&&close(v[i+2],height));
          for(let c=5;c<8;c++)assert.ok(v[j+c]>v[prev+c]*1.2,'Lighter iron above the seam');
        }
      }
    }
  }
});
