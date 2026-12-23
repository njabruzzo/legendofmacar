'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
globalThis.MacarWorld=require('./Underworld');
require('./Figures');
require('./Models');
require('./Stonework');
const book=require('../campaign/maps/campaign-levels.json');
const game=new MacarWorld.Expedition(book,null,()=>.5);
const room=game.world.areas[0],wall=room.y+room.size;
const vertices=[];
for(const {key,data,ix,other} of MacarStone.build(game).batches){
  if(ix||other!=null||key!=='basalt')continue;
  for(let i=0;i<data.length;i+=8)vertices.push({x:data[i],y:data[i+1],z:data[i+2]});
}

test('The blocked south entrance holds stone from floor to lintel without trapping the camera',()=>{
  const gate=vertices.filter(v=>Math.abs(v.x-room.x)<1.25&&v.y>wall-.2);
  for(const height of [.5,1.5,2.5,3.5]){
    assert(gate.some(v=>Math.abs(v.z-height)<.5),'Missing masonry at '+height);
  }
  assert(gate.every(v=>v.z<1||v.y>=wall-.181));
  assert(game.world.free(room.x,wall-.3));
  assert(!game.world.free(room.x,wall+.1));
  assert.equal(game.nearby().act,'pordoom');
});

// Intersect the full line of sight with every basalt triangle. A projected
// vertex alone cannot tell a ceiling tooth from a rock across a dwarf's face.
function blocked(from,to){
  const diff=(a,b)=>a.map((x,i)=>x-b[i]);
  const cross=([a,b,c],[u,v,w])=>[b*w-c*v,c*u-a*w,a*v-b*u];
  const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
  const ray=diff(to,from);
  for(let i=0;i<vertices.length;i+=3){
    const [a,b,c]=vertices.slice(i,i+3).map(({x,y,z})=>[x,y,z]);
    const e=diff(b,a),f=diff(c,a),h=cross(ray,f),det=dot(e,h);
    if(Math.abs(det)<1e-9)continue;
    const s=diff(from,a),u=dot(s,h)/det;
    if(u<0||u>1)continue;
    const q=cross(s,e),v=dot(ray,q)/det,t=dot(f,q)/det;
    if(v>=0&&u+v<=1&&t>=0&&t<=1)return true;
  }
  return false;
}

test('Each brother rests under stone at the legs, clear at the head',()=>{
  assert.equal(new Set(game.kinRemains.map(b=>b.burialYaw)).size,4);
  for(const b of game.kinRemains){
    const sn=Math.sin(b.burialYaw),cs=Math.cos(b.burialYaw);
    const near=(along,r)=>vertices.filter(v=>v.z>.22&&
      Math.hypot(v.x-b.x+sn*along,v.y-b.y-cs*along)<r);
    assert(near(-.3,.38).length,b.art+' has no rockfall');
    const eye=[game.p.x,game.p.y,game.eyeZ];
    for(const dx of [-.12,0,.12]){
      const face=[b.x-sn*.71+cs*dx,b.y+cs*.71+sn*dx,b.z+.27];
      assert(!blocked(eye,face),b.art+' face obscured from spawn');
      assert(!blocked([face[0],face[1],game.eyeZ],face),b.art+' face buried');
    }
    const boot=[b.x+sn*.3,b.y-cs*.3,b.z+.08];
    assert(blocked([boot[0],boot[1],game.eyeZ],boot),b.art+' boots lack cover');
    const [body]=MacarFigures.draw(b,b.z,game.time,false,b.yaw);
    assert(body.settled);
    const [rise]=MacarFigures.draw({...b,spirit:true,fallenAt:undefined,risingAt:0,riseDuration:1.4},b.z,0,false,b.yaw);
    for(let i=0;i<body.data.length;i+=8)for(let axis=0;axis<3;axis++){
      assert.equal(body.data[i+axis],rise.data[i+axis],b.art+' jumped on awakening');
    }
  }
});

test('Only a new expedition frames the collapse, without changing aim or old saves',async()=>{
  const boot=require('./PlayHarness');
  const {game:fresh}=await boot();
  assert(fresh.openingView);
  assert.equal(fresh.p.pitch,0);
  assert.equal(fresh.nearby().act,'pordoom');
  const save=JSON.parse(JSON.stringify(fresh.s));
  assert(!('openingView' in save));
  save.eye.pitch=.19;
  const {game:resume}=await boot({localStorage:{
    getItem:key=>key==='legendofmacar.underworld.book1.v2'?JSON.stringify(save):null,
    setItem(){}
  }});
  assert(!resume.openingView);
  assert.equal(resume.p.pitch,.19);
});

test('Older world scripts without burial angles still produce finite stone and shadows',()=>{
  const cached=new MacarWorld.Expedition(book,null,()=>.5);
  for(const b of cached.kinRemains)delete b.burialYaw;
  const mesh=MacarStone.build(cached);
  assert(mesh.batches.every(b=>b.data.every(Number.isFinite)));
  assert(mesh.shadows.every(p=>[p.x,p.y,p.z].every(Number.isFinite)));
});

test('Cached world without brace dimensions still draws the diagonal oak',()=>{
  const cached={MacarWorld:{...MacarWorld}};
  delete cached.MacarWorld.southBrace;
  new Function('globalThis',require('node:fs').readFileSync(require.resolve('./Stonework'),'utf8'))(cached);
  const mesh=cached.MacarStone.build(game);
  assert(mesh.batches.every(b=>b.data.every(Number.isFinite)));
  assert(mesh.batches.some(({key,ix,data})=>ix===0&&key==='oak'&&
    data.some((y,i)=>i%8===1&&Math.abs(y-wall+.14)<.001&&data[i+1]>room.z+2)));
});
