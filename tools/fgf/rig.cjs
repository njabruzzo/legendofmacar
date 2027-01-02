'use strict';
// Run from repo root: node tools/fgf/rig.cjs /path/to/output
// Diagnostic orthographic projections of actual View.fighter quads, no textures or game lighting.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict');
assert(process.argv[2],'Usage: node tools/fgf/rig.cjs OUTPUT_DIRECTORY');
const base=path.resolve('src/first-person'),out=path.resolve(process.argv[2]);
const {source,compileRig}=require(path.join(base,'FighterFixture'));
require(path.join(base,'Adventure.test'));
const {Expedition}=require(path.join(base,'Underworld'));
const book=require(path.resolve('src/campaign/maps/campaign-levels.json'));

// As in SkeletonFacing.test.js, start 1.8 m in front. A fixed RNG keeps the first counter nonfatal.
function encounter(){
  const g=new Expedition(book,null,()=>.75);
  const foe=g.mobs.find(m=>m.key==='fangedSkeleton');
  assert(foe,'Fanged skeleton missing');
  g.s.ix=foe.ix;
  Object.assign(g.p,{x:foe.x,y:foe.y+1.8,yaw:0});
  const frames=[],poses=new Map();
  function save(label,f){if(!poses.has(label))poses.set(label,f);}
  for(let tick=1;tick<=300;tick++){
    const targeting=g.pendingStrike?.target===foe;
    g.tick(.02,{attack:foe.hp>0&&foe.hits>0&&foe.recovery<.2});
    const body=g.corpses.find(m=>m.key===foe.key&&m.x===foe.x);
    const m=body||foe;
    const f={tick,time:g.time,m:{...m},player:[g.p.x,g.p.y],floor:g.world.floorAt(m.x,m.y)};
    frames.push(f);
    if(body){
      if(g.time-body.fallenAt>=.36-1e-9)save('FALL',f);
      if(g.time-body.fallenAt>=.72){save('DEATH',f);break;}
    }else{
      if(!m.hits&&!m.wind&&!m.walking&&Number.isFinite(m.yaw))save('GROUND',f);
      if(m.wind&&1-m.wind/m.duration>=.60)save('WINDUP',f);
      if(m.outcome==='hit'&&m.hits===1&&m.recovery>0){
        save('CONTACT',f);
        if(m.recovery<=.23)save('RECOVER',f);
      }
      if(m.flash>0&&m.hp>0)save('RECOIL',f);
      // Optional phases on builds with the Chapel guard. Distinguish an
      // actual guard response from other swings that dealt no damage.
      if(m.skeletonGuard&&!m.flash&&!m.wind&&!m.recovery)save('GUARD',f);
      if(targeting&&!g.pendingStrike&&m.skeletonGuard&&g.message.startsWith('Skeleton guards')){
        save('DEFLECT',f);
        // Keep the last observed blocked strike while the sweep is still winding up.
        if(m.attack==='Sweep'&&m.wind>0)poses.set('WIND DEFLECT',f);
      }
    }
  }
  for(const label of ['GROUND','WINDUP','CONTACT','RECOVER','RECOIL','FALL','DEATH'])
    assert(poses.has(label),'Missing observed phase '+label);
  return {frames,poses};
}

// Dispatch the living and corpse branches from the real renderer. Only auxiliary effects are skipped.
const start=source.indexOf('const rigged='),stop=source.indexOf('if(m.wind&&!m.casting)card',start);
assert(start>=0&&stop>start,'View dispatch changed');
const render=compileRig('g','t','quiet','p','source','visible','clamp','shadow','animal','miniature',
  'swingArc','style','renderer','quad',source.slice(start,stop)+'}');
const noop=()=>{},no=()=>false;
function mesh(frame,soft){
  const {m,time,player,floor}=frame,dead=m.fallenAt!=null;
  const faces=[],caps=[],feet=[];
  let minZ=Infinity;
  function quad(material,a,b,c,d,tone){
    assert([...a,...b,...c,...d,...tone].every(Number.isFinite));
    faces.push({points:[a,b,c,d],tone});
    for(const p of [a,b,c,d]){
      minZ=Math.min(minZ,p[2]-floor);
      if(!dead&&p[2]-floor<.16)feet.push(p);
    }
    if(material==='iron'&&a===d)caps.push(a);
  }
  render({time,corpses:dead?[m]:[],mobs:dead?[]:[m]},time,false,{x:player[0],y:player[1]},
    {floorAt:()=>floor},()=>true,(x,a,b)=>Math.max(a,Math.min(b,x)),noop,no,no,noop,'Hybrid',{soft},quad);
  assert(faces.length&&caps.length>=2);
  const [hand,tip]=caps;
  const marker=hand.map((x,j)=>.43*x+.57*tip[j]); // SkeletonBladeContact.test.js
  return {faces,feet,hand,tip,marker,minZ};
}

// Each sector of a limb emits three side quads, then two cap triangles.
// Identify the two horizontal foot bones by their low endpoints in GROUND.
// Track these same faces through the fall, when the lowest bone may be the skull.
function footSectors(faces,floor,soft){
  const ids=[];
  for(let i=3;i+1<faces.length;i++){
    const a=faces[i].points,b=faces[i+1].points;
    if(a[0]===a[3]&&b[0]===b[3]&&a[0][2]-floor<.16&&b[0][2]-floor<.16)
      ids.push(i-3);
  }
  assert.equal(ids.length,2*(soft?4:6),'Expected two foot bones');
  return ids;
}
function footGap(q,ids,floor){
  let gap=Infinity;
  for(const i of ids){
    for(const face of q.faces.slice(i,i+5)){
      for(const p of face.points)gap=Math.min(gap,p[2]-floor);
    }
  }
  return gap;
}
function summarize(run,soft){
  const {frames,poses}=run,first=poses.get('GROUND'),contact=poses.get('CONTACT');
  const reference=mesh(first,soft).feet;
  let slip=0,peak=-Infinity,peakTick;
  const cached=new Map();
  for(const f of frames){
    const q=mesh(f,soft);
    if(f.tick>=first.tick&&f.tick<=poses.get('RECOIL').tick){
      assert.equal(q.feet.length,reference.length);
      q.feet.forEach(([x,y],j)=>{slip=Math.max(slip,Math.hypot(x-reference[j][0],y-reference[j][1]));});
      const reach=q.tip[1]-f.m.y;
      if(reach>peak){peak=reach;peakTick=f.tick;}
    }
    if([...poses.values()].includes(f))cached.set(f,q);
  }
  const ids=footSectors(cached.get(first).faces,first.floor,soft);
  const records=[];
  for(const [label,f] of poses){
    const q=cached.get(f);
    const local=p=>[p[0]-f.m.x,p[1]-f.m.y,p[2]-f.floor];
    records.push({label,tick:f.tick,guard:f.m.skeletonGuard===true,hp:f.m.hp,flash:f.m.flash,wind:f.m.wind,recovery:f.m.recovery,
      quads:q.faces.length,minZ:q.minZ,footGapZ:footGap(q,ids,f.floor),hand:local(q.hand),tip:local(q.tip),marker:local(q.marker)});
  }
  const p=cached.get(contact).tip;
  return {meshes:cached,report:{mode:soft?'Hybrid soft':'Hybrid full',key:first.m.key,dt:.02,
    axes:'world XYZ metres relative to root and floor, facing +Y',maxFootSlipXY:slip,
    swingHitTick:contact.tick,peakTipReachTick:peakTick,tipToPlayerAxisXY:Math.hypot(p[0]-contact.player[0],p[1]-contact.player[1]),records}};
}

// RGB PNG with unfiltered scanlines. No graphics stack or external packages required.
function png(width,height,rgb){
  function chunk(type,data){
    const bytes=Buffer.alloc(data.length+12);
    bytes.writeUInt32BE(data.length);bytes.write(type,4);data.copy(bytes,8);
    let crc=0xffffffff;
    for(const b of bytes.subarray(4,-4)){
      crc^=b;
      for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    }
    bytes.writeUInt32BE((~crc)>>>0,bytes.length-4);
    return bytes;
  }
  const header=Buffer.alloc(13);
  header.writeUInt32BE(width);header.writeUInt32BE(height,4);header[8]=8;header[9]=2;
  const row=3*width,data=Buffer.alloc((row+1)*height);
  for(let y=0;y<height;y++)rgb.copy(data,1+(row+1)*y,row*y,row*(y+1));
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
    chunk('IDAT',zlib.deflateSync(data,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ';
const glyphs=[
 '699f99','e9e99e','788887','e9999e','f8e88f','f8e888','78b997','99f999','e4444e',
 '72222c','9acaa9','88888f','9ff999','9ddbb9','699996','e99e88','6999b7','e99ea9',
 '78611e','f22222','999996','999966','999ff9','996699','996222','f1248f',
 '699996','262227','69168f','e1611e','99f111','f8e11e','68e996','f12244','696996','699711','000000'
];
// Compare the final RGB pixels of each body cell. A pixel is in the
// silhouette if at least one of its four depth samples hit the mesh.
// Keep overlap-only color changes separate from changes to the outline.
function compareCells(rgb,mask,width,origin,target,w,h){
  let groundPixels=0,posePixels=0,silhouetteXor=0,rgbChanged=0,overlapRgbChanged=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=origin+y*width+x,b=target+y*width+x;
    groundPixels+=mask[a];posePixels+=mask[b];
    if(mask[a]!==mask[b])silhouetteXor++;
    if(rgb[3*a]!==rgb[3*b]||rgb[3*a+1]!==rgb[3*b+1]||rgb[3*a+2]!==rgb[3*b+2]){
      rgbChanged++;
      if(mask[a]&&mask[b])overlapRgbChanged++;
    }
  }
  assert(groundPixels&&posePixels,'Empty projected mesh');
  return {groundPixels,posePixels,silhouetteXor,rgbChanged,overlapRgbChanged};
}
function sheet(run,soft){
  const {meshes,report}=summarize(run,soft),cell=320,row=348,left=92,top=86;
  const width=left+cell*run.poses.size,height=top+3*row,rgb=Buffer.alloc(width*height*3);
  const mask=new Uint8Array(width*height),views=['FRONT','SIDE','REAR'];
  const ink=[229,229,217],accent=[108,206,212],bg=[16,24,34];
  function fill(x,y,w,h,color){
    for(let j=y;j<y+h;j++)rgb.fill(Buffer.from(color),3*(j*width+x),3*(j*width+x+w));
  }
  function label(text,x,y,color,size=2){
    for(const char of text){
      const shape=glyphs[letters.indexOf(char)];
      for(let j=0;j<6;j++)for(let i=0;i<4;i++)
        if(parseInt(shape[j],16)&(8>>i))fill(x+i*size,y+j*size,size,size,color);
      x+=6*size;
    }
  }
  fill(0,0,width,height,bg);
  label('FANGED SKELETON   HYBRID '+(soft?'SOFT':'FULL')+'   DEPTH TESTED MESH   50 HZ',16,10,ink,3);
  const scale=144,ss=2,W=cell*ss,H=row*ss;
  const depth=new Float32Array(W*H),color=Buffer.alloc(W*H*3);
  function triangle(a,b,c,tone){
    const [ax,ay,az]=a,[bx,by,bz]=b,[cx,cy,cz]=c;
    const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
    if(Math.abs(det)<1e-9)return;
    const x0=Math.floor(Math.min(ax,bx,cx)),x1=Math.ceil(Math.max(ax,bx,cx));
    const y0=Math.floor(Math.min(ay,by,cy)),y1=Math.ceil(Math.max(ay,by,cy));
    assert(x0>=0&&y0>=0&&x1<W&&y1<H,'Projection clipped');
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const u=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/det;
      const v=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/det;
      if(u<0||v<0||u+v>1)continue;
      const z=u*az+v*bz+(1-u-v)*cz,i=y*W+x;
      if(z<=depth[i])continue;
      depth[i]=z;
      for(let j=0;j<3;j++)color[3*i+j]=tone[j];
    }
  }
  function raster(f,faces,r,pixels,coverage,stride,X,Y){
    const axis=([x,y])=>r===0?[-x,y]:r===1?[y,x]:[x,-y];
    // Fixed framing on living poses prevents apparent lateral slip. Reframe the horizontal corpse.
    const mid=axis([f.m.x,f.m.y])[0]+(r===1?(f.m.fallenAt==null?.70:-.80):0);
    function project(p){
      const [x,z]=axis(p);
      return [ss*(cell/2+scale*(x-mid)),ss*(326-scale*(p[2]-f.floor)),z];
    }
    depth.fill(-Infinity);color.fill(Buffer.from([27,39,52]));
    color.fill(Buffer.from([82,112,128]),326*ss*W*3,327*ss*W*3);
    for(const face of faces){
      const [a,b,c,d]=face.points.map(project);
      const tone=face.tone.map(t=>Math.min(255,Math.round(255*Math.pow(Math.max(0,t),.7))));
      triangle(a,b,c,tone);triangle(a,c,d,tone);
    }
    for(let y=0;y<row-4;y++)for(let x=0;x<cell-4;x++){
      const sample=2*y*W+2*x,pixel=(Y+y)*stride+X+x;
      coverage[pixel]=depth[sample]!==-Infinity||depth[sample+1]!==-Infinity||
        depth[sample+W]!==-Infinity||depth[sample+W+1]!==-Infinity;
      for(let j=0;j<3;j++){
        const k=3*sample+j;
        pixels[3*pixel+j]=(color[k]+color[k+3]+color[k+3*W]+color[k+3*W+3]+2)>>2;
      }
    }
  }
  // The control is a diagnostic clone, never a recorded frame or a sheet column.
  // Keep the exact sweep progress, hit state, location and heading for both renders.
  const blocked=run.poses.get('WIND DEFLECT');
  const control=blocked?mesh({...blocked,m:{...blocked.m,skeletonGuard:false}},soft):null;
  report.windDeflectVsGuardOff=blocked?{}:null;
  let col=0;
  for(const [name,f] of run.poses){
    const {faces}=meshes.get(f),X=left+cell*col++;
    label(name,X+12,40,accent,3);label('TICK '+f.tick,X+12,65,ink);
    for(const [r,view] of views.entries()){
      const Y=top+row*r;
      if(col===1)label(view,14,Y+row/2,accent);
      raster(f,faces,r,rgb,mask,width,X,Y);
      if(name==='WIND DEFLECT'){
        const stride=2*cell,pixels=Buffer.alloc(stride*row*3),coverage=new Uint8Array(stride*row);
        raster(f,control.faces,r,pixels,coverage,stride,0,0);
        raster(f,faces,r,pixels,coverage,stride,cell,0);
        const {groundPixels:guardOffPixels,posePixels:guardOnPixels,...delta}=
          compareCells(pixels,coverage,stride,0,cell,cell-4,row-4);
        report.windDeflectVsGuardOff[view]={guardOffPixels,guardOnPixels,...delta};
      }
    }
  }
  const labels=[...run.poses.keys()];
  report.vsGround={};
  for(const label of ['CONTACT','GUARD','DEFLECT','WIND DEFLECT']){
    // Missing optional poses are not evidence of identical geometry.
    const result=report.vsGround[label]=run.poses.has(label)?{}:null;
    if(!result)continue;
    for(const [r,view] of views.entries()){
      const origin=(top+row*r)*width+left;
      const m=result[view]=compareCells(rgb,mask,width,origin+cell*labels.indexOf('GROUND'),
        origin+cell*labels.indexOf(label),cell-4,row-4);
      if(label==='CONTACT')assert(m.silhouetteXor>0&&m.rgbChanged>0,'Motion control failed in '+view);
    }
  }
  console.log(JSON.stringify(report,(_,v)=>typeof v==='number'?+v.toFixed(6):v));
  return png(width,height,rgb);
}
const run=encounter();
fs.mkdirSync(out,{recursive:true});
for(const soft of [false,true])fs.writeFileSync(path.join(out,soft?'rig-soft.png':'rig-full.png'),sheet(run,soft));
