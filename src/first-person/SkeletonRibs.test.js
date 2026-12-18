'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const start=source.indexOf('    function fighter(');
const build=new Function('renderer','quad',source.slice(start,source.indexOf('    for(const m of g.corpses',start))+';return fighter');

// Follow shared vertices through the emitted surfaces. A disconnected pair
// of straight bars must not count as a continuous rib, even in silhouette.
function surfaces(faces){
  const adjacent=new Map();
  for(const face of faces)for(const vertex of face){
    if(!adjacent.has(vertex))adjacent.set(vertex,new Set());
    adjacent.get(vertex).add(face);
  }
  const parts=[];
  for(const vertex of adjacent.keys()){
    const vertices=new Set([vertex]),part=new Set();
    for(const v of vertices){
      for(const face of adjacent.get(v)){
        part.add(face);
        for(const p of face)vertices.add(p);
      }
      adjacent.delete(v);
    }
    parts.push({vertices:[...vertices],faces:part});
  }
  return parts;
}

function checkTriangle(a,b,c){
  const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((n,i)=>n-a[i]);
  assert(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-8,'Nondegenerate bone triangle');
}

for(const key of ['skeleton','fangedSkeleton'])for(const soft of [false,true]){
  for(const yaw of [0,.74,Math.PI,-1.3])for(const [wind,strike,hit] of [[0,0,0],[1,0,0],[0,1,0],[0,0,1]]){
    const cs=Math.cos(yaw),sn=Math.sin(yaw),lean=-.10*wind+.14*strike-.10*hit;
    const faces=[];
    let count=0;
    const fighter=build({soft},(material,a,b,c,d)=>{
      count++;
      if(material==='bone')faces.push([a,b,c,d]);
    });
    fighter({art:'skeleton',key,x:0,y:0,size:1/.88,yaw},0,0,wind,strike,hit);
    const budget=key==='skeleton'?1092:1098;
    assert(count<=(soft?budget*2/3:budget),'Keep the previous skeleton face budget');

    // Undo heading and chest lean so the same bounds apply throughout combat.
    const parts=surfaces(faces).map(({vertices,faces})=>({
      faces,points:vertices.map(([x,y,z])=>[x*cs+y*sn,x*sn-y*cs-lean*(z-.45)/.28,z])
    }));
    assert(parts.some(part=>part.points.some(([x,d,z])=>
      Math.hypot(x,d,z-.73)<1e-8)),'Spine bends at the chest to follow the ribs');
    const chest=parts.filter(({points})=>points.every(([x,,z])=>Math.abs(x)<.165&&z>.5&&z<.77));
    const sternum=chest.find(({points})=>points.every(([x,d])=>Math.abs(x)<.03&&d>.045));
    assert(sternum&&sternum.points.some(([,d,z])=>z>.73&&d>.065)&&
      sternum.points.some(([,d,z])=>z<.64&&d>.075),'Raised sternum spans the upper ribs');
    assert(sternum.points.every(([,,z])=>z>.60),'Sternum stops above lower arch');
    for(const side of [-1,1]){
      const ribs=chest.filter(({points})=>points.some(([x])=>side*x>.095));
      assert.equal(ribs.length,5,'Five separate ribs on each side');
      const height=rib=>Math.max(...rib.points.map(([,,z])=>z));
      ribs.sort((a,b)=>height(b)-height(a));
      for(const [i,rib] of ribs.entries()){
        const {points}=rib;
        if(i)assert(height(ribs[i-1])-height(rib)>.025,'Distinct rib levels');
        assert(points.some(([x,d])=>Math.abs(x)<.02&&Math.abs(d)<.02),'Root at spine');
        assert(points.some(([x,d])=>side*x>.095&&d>.02&&d<.06),'Outward curve');
        const front=points.filter(([,d])=>d>.075);
        const gap=Math.min(...front.map(([x])=>side*x));
        assert(Number.isFinite(gap)&&gap>=0,'Rib returns around the front');
        if(i<3){
          assert(gap<.02,'Upper rib reaches sternum');
          assert(front.some(([x,d,z])=>{
            const t=(.742-z)/.119;
            const sternumDepth=.073+.015*t+lean*(1-.4*t-(z-.45)/.28);
            return t>=0&&t<=1&&Math.abs(x)/.019+Math.abs(d-sternumDepth)/.012<1;
          }),'Upper rib overlaps the sternum during attack');
        }
        else assert(gap>(i===3?.03:.055),'Lower ribs leave a widening arch');
        for(const [a,b,c,d] of rib.faces){
          checkTriangle(a,b,c);
          if(d!==a)checkTriangle(a,c,d);
        }
      }
    }
  }
}
