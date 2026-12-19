'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
require('./Adventure.test');
globalThis.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
const {Expedition,axes,stride,offset,gap,bearing}=globalThis.MacarWorld;
const g=new Expedition(require('../campaign/maps/campaign-levels.json'),null,()=>.7);

// Intersect a horizontal ray with the room shell at the player's eye height.
// A rendered wall must not close a route that movement accepts, or vice versa.
function wallAtEye(batches,a,d,lateral){
  const p=offset(a,d,lateral,a.size),eye=a.z+1.46;
  const normal=axes[d][0]?0:1,side=1-normal;
  const origin=normal?p.y:p.x,u=side?p.y:p.x;
  for(const {data:v} of batches)for(let i=0;i<v.length;i+=24){
    const x0=v[i+side],y0=v[i+2],x1=v[i+8+side]-x0,y1=v[i+10]-y0;
    const x2=v[i+16+side]-x0,y2=v[i+18]-y0;
    const det=x1*y2-x2*y1;
    if(Math.abs(det)<1e-7)continue;
    const s=((u-x0)*y2-(eye-y0)*x2)/det,t=((eye-y0)*x1-(u-x0)*y1)/det;
    if(s<-.00001||t<-.00001||s+t>1.00001)continue;
    const point=(1-s-t)*v[i+normal]+s*v[i+8+normal]+t*v[i+16+normal];
    if(Math.abs(point-origin)<.025)return true;
  }
  return false;
}

let rooms=0,ways=0,bridges=0,solid=0,seals=0;
for(let n=1;n<=10;n++){
  if(n>1){g.floor.lever=true;g.travel(n);}
  const mesh=MacarStone.build(g);
  assert(!mesh.batches.some(b=>b.key.startsWith('room-')),'Painted vista in floor '+n);
  // Isolate level geometry from monsters and traps. Exercise actual movement.
  g.mobs=[];
  for(const a of g.world.areas){
    rooms++;
    const shell=mesh.batches.filter(b=>b.ix===a.ix&&b.other==null);
    if(a.landing){
      const {x,y,h}=a.landing;
      assert(Math.abs(g.world.floorAt(x,y)-a.z-h)<.001);
      assert(g.world.free(x+1.35,y));
      Object.assign(g.p,{x:x+1.35,y,yaw:-Math.PI/2});
      g.s.ix=a.ix;
      assert.equal(g.nearby()?.act,n===10?'return':'stair');
    }
    if(!a.ix&&n>1){
      Object.assign(g.p,{x:a.x,y:a.y+2.45,yaw:bearing({x:a.x,y:a.y+2.45},a.anchor)});
      g.s.ix=a.ix;
      if(a.secret?.d===2)Object.assign(g.p,{x:a.anchor.x,y:a.anchor.y-1.55,yaw:Math.PI});
      assert.equal(g.nearby()?.act,'return','Arrival lift on floor '+n);
    }
    for(let d=0;d<4;d++){
      const b=g.world.areas[a.exits[d]],secret=a.secret?.d===d;
      const id='Floor '+n+', room '+a.ix+', direction '+d;
      for(const u of [-.77,0,.77])assert.equal(wallAtEye(shell,a,d,u),!b&&!secret,id+' shell');
      const outside=offset(a,d,0,a.size+.4);
      if(!b){
        assert(!g.world.free(outside.x,outside.y),id+' closed');
        if(!secret){solid++;continue;}
        seals++;
        g.s.ix=a.ix;
        const seal=g.items.find(o=>o.ix===a.ix&&o.act==='panel');
        assert(seal,id+' missing seal');
        Object.assign(g.p,offset(a,d,0,a.size-1.42),{yaw:d*Math.PI/2});
        assert.equal(g.nearby()?.act,'panel',id+' interaction');
        // The vault may be guarded. Clear the encounter to test the seal.
        if(g.hostile(g.room)){
          g.floor.cleared.push(a.ix);
          g.floor.foes[a.ix]=[];
        }
        g.command('use');
        assert(g.floor.open[a.ix]&&g.world.free(outside.x,outside.y),id+' open vault');
        assert(g.items.some(o=>o.ix===a.ix&&o.act==='vault'),id+' treasure');
        for(let i=0;i<32;i++)g.walk(1/60,{forward:1});
        assert(Math.hypot(g.p.x-a.x,g.p.y-a.y)>a.size,id+' enter vault');
        continue;
      }
      ways++;
      assert.equal(b.exits[(d+2)%4],a.ix,id+' return exit');
      const corridor=mesh.batches.filter(q=>(q.ix===a.ix&&q.other===b.ix)||(q.ix===b.ix&&q.other===a.ix));
      const bridge=a.scene==='bridge'||b.scene==='bridge';
      assert(corridor.some(q=>q.key===(bridge?'oak':'flag')),id+' floor');
      if(bridge){
        bridges++;
        for(const side of [-1,1]){
          const rail=offset(a,d,side*(gap+.25),stride/2);
          assert(!g.world.free(rail.x,rail.y),id+' bridge edge');
        }
      }
      Object.assign(g.p,offset(a,d,0,a.size-.84),{yaw:bearing(a,b)});
      g.s.ix=a.ix;g.floor.traps[a.ix]=g.floor.traps[b.ix]=true;
      const start=g.p.x*axes[d][0]+g.p.y*axes[d][1];
      const length=stride-b.size-a.size+1.68;
      for(let i=0;i<Math.ceil(length*60/3.62);i++)g.walk(1/60,{forward:1});
      const travelled=g.p.x*axes[d][0]+g.p.y*axes[d][1]-start;
      assert(travelled>=length-.01&&g.s.ix===b.ix,id+' cannot cross');
    }
  }
}
assert.deepEqual([rooms,ways,bridges,solid,seals],[137,354,88,142,52]);
const html=fs.readFileSync(path.resolve(__dirname,'../../first-person.html'),'utf8');
assert(!/id="sheet-(mine|halls|wild|deep|paths)"/.test(html));
console.log(rooms+' rooms, '+ways/2+' routes including '+bridges/2+' bridges crossed both ways, '+solid+' solid walls, '+seals+' working vaults');
