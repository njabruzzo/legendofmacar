'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root={MacarWorld:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'Stonework.js'),'utf8'),root);

test('Static masonry subdivision retains exact positions, UVs, color and order',()=>{
  let count=0;
  for(const width of [.2,.86,.87,1.72,3.9,9.4]){
    for(const height of [.2,.86,.87,2.3,5.5]){
      for(const twist of [0,.125,-.46]){
        for(const rows of [0,1,3,7]){
          const a=[-12.7,9.25,-2.1],b=[a[0]+width,a[1]+twist,a[2]+.17*width];
          const d=[a[0]+twist,a[1]+.12*height,a[2]+height];
          const c=[b[0]+d[0]-a[0]+twist,b[1]+d[1]-a[1]-twist,b[2]+d[2]-a[2]+twist];
          for(const Type of [Array,Float32Array,Float64Array,Int16Array]){
            const [pa,pb,pc,pd]=[a,b,c,d].map(p=>Type===Array?p:new Type(p));
            const tone=[.72,1.23,.87],u=2.7,v=.93,left=-.25,base=.11;
            const mesh=root.MacarStone.batches(true);
            mesh.quad('ashlar',pa,pb,pc,pd,tone,u,v,left,base,rows);
            const steps=p=>Math.max(1,Math.ceil(Math.hypot(p[0]-pa[0],p[1]-pa[1],p[2]-pa[2])/.86));
            const w=rows?1:steps(pb),h=rows||steps(pd),expected=[];
            const emit=(i,j)=>{
              const s=i/w,t=j/h;
              for(let k=0;k<3;k++)expected.push(pa[k]+s*(pb[k]-pa[k])+t*(pd[k]-pa[k])+s*t*(pa[k]-pb[k]+pc[k]-pd[k]));
              expected.push(left+u*s,base+v*(1-t),...tone);
            };
            if(w*h>1){
              for(let j=0;j<h;j++)for(let i=0;i<w;i++){
                emit(i,j);emit(i+1,j);emit(i+1,j+1);emit(i,j);emit(i+1,j+1);emit(i,j+1);
              }
            }else{
              const add=(p,x,y)=>expected.push(...p,x,y,...tone);
              add(pa,left,base+v);add(pb,left+u,base+v);add(pc,left+u,base);
              add(pa,left,base+v);add(pc,left+u,base);add(pd,left,base);
            }
            const batches=mesh.finish();
            assert.equal(batches.length,1);
            assert.equal(batches[0].key,'ashlar');
            assert.deepEqual(Array.from(batches[0].data),Array.from(new Float32Array(expected)));
            count++;
          }
        }
      }
    }
  }
  assert.equal(count,1440);
});
