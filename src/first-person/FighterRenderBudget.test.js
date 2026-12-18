'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const source=readFileSync(join(__dirname,'View.js'),'utf8');
const start=source.indexOf('    function fighter(');
const end=source.indexOf('    for(const m of g.corpses',start);
assert(start>=0&&end>start,'fighter renderer source');
const build=new Function('Math','p','renderer','quad',source.slice(start,end)+'\nreturn fighter;');

for(const soft of [false,true]){
  for(const [art,key,fullFaces,softFaces,budget] of [
    ['skeleton','skeleton',1062,708,soft?14:18],
    ['skeleton','fangedSkeleton',1068,712,soft?14:18],
    ['ogre','ogress',640,480,soft?16:20]
  ]){
    for(const yaw of [0,1.2,3.2,-.7]){
      for(const pose of [
        [.1,0,0,0,0,0,0,false],
        [.1,0,.85,.1,.3,.06,-.05,false],
        [.1,0,0,.9,0,-.03,.06,false],
        [.1,Math.PI/2,0,0,0,0,0,true]
      ]){
        let trigCalls=0,faces=0;
        const ring=[];
        const math=Object.create(Math);
        math.atan2=()=>assert.fail('Explicit yaw already supplies the heading');
        math.sin=x=>{trigCalls++;return Math.sin(x);};
        math.cos=x=>{trigCalls++;return Math.cos(x);};
        const fighter=build(math,{x:4,y:8},{soft},(material,a,b,c,d,tone)=>{
          // Three side quads followed by two caps at each angle. Recover the
          // same offset from both tapered ends and each full-width station.
          // Skeletons emit 20 tapered segments, 10 swept ribs and the skull.
          // Each rib has five shared-ring spans and a fan of tip triangles.
          const n=soft?4:6;
          const ribFace=faces-20*5*n;
          if(art==='skeleton'&&ribFace>=0&&ribFace<10*6*n){
            assert.equal(material,'bone');
            assert.equal(a===d,ribFace%(6*n)>=5*n,'Only the tip uses a triangle fan');
          }else if(art==='skeleton'&&ribFace>=10*6*n)assert(material==='bone'||material==='plain');
          else switch(faces%5){
            case 0: ring[0]=a; break;
            case 1: ring[1]=a; break;
            case 2: ring[2]=a; ring[3]=d; break;
            case 3: ring[4]=a; break;
            case 4:
              for(let i=0;i<3;i++){
                const start=ring[4][i],span=a[i]-start,offset=(ring[0][i]-start)/.55;
                assert(Math.abs(ring[1][i]-start-.18*span-offset)<1e-10);
                assert(Math.abs(ring[2][i]-start-.82*span-offset)<1e-10);
                assert(Math.abs(ring[3][i]-a[i]-.55*offset)<1e-10);
              }
          }
          faces++;
          assert(typeof material==='string');
          for(const point of [a,b,c,d,tone])assert(point.every(Number.isFinite));
        });
        fighter({art,key,yaw,size:1.8,x:1,y:2,fallenAt:pose[1]?0:undefined},...pose);
        assert.equal(faces,soft?softFaces:fullFaces,key+' face count');
        assert(trigCalls<=budget,key+' redundant pose trigonometry: '+trigCalls);
      }
    }
  }
}
// Unspecified yaw still follows the player, unless a stored fall direction overrides it.
for(const [heading,expected] of [[{},1],[{fallDir:0},0]]){
  let calls=0;
  const math=Object.create(Math);
  math.atan2=(x,y)=>{calls++;return Math.atan2(x,y);};
  const fighter=build(math,{x:4,y:8},{soft:true},()=>{});
  fighter({art:'orc',size:1.8,x:1,y:2,...heading},0);
  assert.equal(calls,expected,'Only resolve a missing heading');
}
console.log('96 fighter poses: finite geometry, matching ring offsets and bounded trigonometry');

// The bone material is deterministic, opaque and neutral; the actor tint
// supplies its color. Eye embers and socket hollows keep the plain material.
{
  const textureSource=source.slice(source.indexOf('  function texture(key)'),source.indexOf('  const vertex='));
  const material=()=>{
    const c={getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
      putImageData:img=>{c.pixels=img.data;}})};
    const texture=new Function('textures','atlas','materials','document',textureSource+';return texture;')
      (new Map(),new Map(),[],{createElement:()=>c});
    const result=texture('bone');
    assert.equal(result.kind,0);
    assert.equal(result.c.width,96);
    assert.equal(result.c.height,96);
    const data=result.c.pixels;
    const tones=new Set();
    for(let i=0;i<data.length;i+=4){
      assert.equal(data[i],data[i+1]);assert.equal(data[i],data[i+2]);
      assert.equal(data[i+3],255);assert(data[i]>=156);
      tones.add(data[i]);
    }
    assert(tones.size>30,'Visible tonal variation');
    assert.equal(texture('bone'),result,'Reuse baked texture');
    return data;
  };
  assert.deepEqual(material(),material());
  for(const soft of [false,true]){
    let bones=0,eyes=0;
    const fighter=build(Math,{x:0,y:2},{soft},(key,a,b,c,d,tone)=>{
      if(key==='bone')bones++;
      if(tone[0]>1&&key==='plain')eyes++;
    });
    fighter({art:'skeleton',key:'fangedSkeleton',size:1.8,x:0,y:0,yaw:0},0);
    assert(bones>600,'Body and skull use the textured bone material');
    assert(eyes>0,'Eye embers retain untextured emissive tint');
  }
}
