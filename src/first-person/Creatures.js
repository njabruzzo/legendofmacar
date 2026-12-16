/* Skinned creatures from Quaternius. See README for source licenses.
 * Geometry and pose matrices are indexed. Only visible animals are skinned.
 * CPU skinning keeps this compatible with the WebGL 1 pipeline and lets
 * animals share dungeon light sources and the depth buffer. */
(function(root){
  'use strict';
  const clips={
    rat:{model:'Rat',height:.99,contact:9/14,colors:[[.60,.44,.36],[.81,.34,.28],[.07,.04,.04],[2.9,.35,.06],[3,2,1.2]]},
    spider:{model:'Spider',height:.53,contact:10/15,colors:[[.37,.31,.54],[2.18,.29,.05]]},
    spiderHuge:{model:'Spider',height:.48,contact:10/15,colors:[[.53,.32,.22],[2.1,.65,.08]]},
    spiderGiant:{model:'Spider',height:.68,contact:10/15,colors:[[.55,.23,.59],[2.7,.73,.18]]},
    phasespider:{model:'Spider',height:.56,contact:10/15,colors:[[.32,.75,.98],[.48,2.1,2.9]]},
    spiderQueen:{model:'Spider',height:.62,contact:10/15,colors:[[.62,.16,.37],[2.93,1.51,.27]]},
    spiderLord:{model:'Spider',height:.65,contact:10/15,colors:[[.32,.45,.31],[1.32,2.38,.36]]},
    warg:{model:'Wolf',height:1.04,contact:8/27,colors:[[.25,.29,.44],[.48,.42,.49],[2.4,.38,.06],[.06,.05,.06],[.05,.03,.03],[2.68,.5,.18],[2.1,1.7,1.5]]},
    hellHound:{model:'Wolf',height:.94,contact:8/27,colors:[[.48,.16,.09],[1.28,.39,.11],[3.4,.64,.09],[.11,.03,.01],[.11,.04,.01],[2.89,.77,.08],[3,1.5,.3]]},
    wolf:{model:'Wolf',height:.98,contact:8/27,colors:[[.409,.396,.377],[.65,.545,.4],[2.1,.82,.09],[.065,.04,.03],[.05,.03,.035],[2.6,.65,.08],[3.,2.,1.]]}
  };
  const loaded=new Map(),buffers=new WeakMap();
  function unpack(data,Type){
    const keys='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    const bytes=new Uint8Array(Math.floor(data.replace(/=+$/,'').length*.75));
    let j=0;
    for(let i=0;i<data.length;i+=4){
      const a=keys.indexOf(data[i]),b=keys.indexOf(data[i+1]),c=keys.indexOf(data[i+2]),d=keys.indexOf(data[i+3]);
      bytes[j++]=(a<<2)|(b>>4);
      if(c>=0)bytes[j++]=(b<<4)|(c>>2);
      if(d>=0)bytes[j++]=(c<<6)|d;
    }
    return new Type(bytes.buffer);
  }
  function read(name){
    if(loaded.has(name))return loaded.get(name);
    const src=root.MacarSkins[name],keys=unpack(src.matrices,Int16Array);
    const mat=new Float32Array(keys.length);
    for(let i=0;i<mat.length;i++)mat[i]=keys[i]*src.scale[i%4];
    const data={mat,clips:src.clips,stride:12*src.count,rest:unpack(src.rest,Int16Array),xyz:unpack(src.xyz,Float32Array),
      bone:unpack(src.joints,Uint8Array),weight:unpack(src.weights,Uint8Array),tri:unpack(src.faces,Uint16Array)};
    // Nose tips on the wolf and the eyes on smaller creatures supply
    // contact points. Cache unique vertex offsets, independent of the pose.
    const face={Wolf:3,Spider:1,Rat:4}[name],indices=new Set();
    for(let k=0;k<data.tri.length;k+=4)if(data.tri[k+3]===face)
      for(let j=0;j<3;j++)indices.add(3*data.tri[k+j]);
    data.face=Uint16Array.from(indices);
    loaded.set(name,data);return data;
  }
  const clamp=x=>Math.min(1,Math.max(0,x));
  // Coat coordinates are fixed to the idle pose. A second tint gives
  // spiders banded legs and a dorsal stripe, and mammals a darker mantle.
  function markings(model,spec){
    const r=model.rest,paint=new Float32Array(r.length/3*5);
    for(let i=0,j=0;i<r.length;i+=3){
      const x=r[i]/16000,y=r[i+1]/16000,z=r[i+2]/16000,X=Math.abs(x);
      let a=.61+.56*clamp(y*1.8),b=a,c=a;
      if(spec.model==='Spider'){
        const joint=X>.42&&y>.48&&y<.64;
        const band=X<.29&&y>.64&&z<.03&&Math.abs(X-.13*Math.abs(Math.sin(10*z)))<.073;
        if(joint||band){a=2.9;b=1.26;c=.42}
        else{a*=.64;b*=.68;c*=.93}
      }else{
        const spine=clamp(1-X*(spec.model==='Rat'?4:7))*clamp((y-.5)*4);
        const cream=clamp((.48-y)*6)*clamp((z+.2)*3);
        a+=cream*.41-spine*.56;b+=cream*.43-spine*.52;c+=cream*.39-spine*.38;
      }
      const scale=spec.model==='Wolf'?1.85:1.34;
      paint[j++]=(z+.85*X+.18*y)*scale;
      paint[j++]=(y+.41*X-.23*z)*scale;
      paint[j++]=a;paint[j++]=b;paint[j++]=c;
    }
    return paint;
  }
  function animation(m,time,quiet){
    const spec=clips[m.key],model=read(spec.model);
    if(m.fallenAt!=null)return ['Death',quiet?1:clamp((time-m.fallenAt)/model.clips.Death[2])];
    if(quiet)return ['Idle',0];
    if(m.wind>0)return ['Attack',spec.contact*clamp(1-m.wind/(m.duration||.58))];
    if(m.recovery>0)return ['Attack',1-(1-spec.contact)*clamp(m.recovery/.46)];
    if(m.flash>0&&model.clips.Flinch)return ['Flinch',clamp(1-m.flash/.32)];
    if(!m.walking)return ['Idle',((time+(m.phase||0))/model.clips.Idle[2])%1];
    const key=m.mode==='chase'&&model.clips.Run?'Run':'Walk';
    return [key,((m.travelled||0)/(m.size*(key==='Run'?1.31:.85))+(m.phase||0))%1];
  }
  const smooth=x=>{const u=clamp(x);return u*u*(3-2*u)};
  function wolfPose(M,dip,turn){
    // Add a shoulder crouch to the source clip, keeping the paws planted.
    // All nine bones of the head, jaw and ears rotate as a unit at the neck.
    const sn=Math.sin(turn),cs=Math.cos(turn),pivot=.63;
    for(let j=2;j<=21;j++){
      const k=j*12;
      M[k+7]-=dip*(j<5?(j-1)/4:j<=15?1:j===16||j===19?.63:j===18||j===21?0:.35);
      if(j<7||j>15)continue;
      for(let i=k;i<k+4;i++){
        const x=M[i],z=M[i+8]-(i===k+3?pivot:0);
        M[i]=x*cs+z*sn;
        M[i+8]=z*cs-x*sn+(i===k+3?pivot:0);
      }
    }
  }
  function draw(m,z,time,quiet,yaw){
    const spec=clips[m.key];
    if(!spec)return;
    const model=read(spec.model),{mat,stride,tri,xyz,bone,weight}=model;
    const coat=model.coat??=markings(model,spec);
    let buf=buffers.get(m);
    if(!buf){
      buf={points:new Float32Array(xyz.length),palette:new Float32Array(stride),
        batch:{key:'pelt',data:new Float32Array(tri.length*6)}};
      buffers.set(m,buf);
      // Render-only state must stay out of encounter saves.
      Object.defineProperty(m,'muzzle',{value:{},configurable:true});
    }
    const [key,u]=animation(m,time,quiet);
    // A settled mesh is reusable only for the same corpse transform and death.
    const settled=buf.settledAt;
    if(key==='Death'&&u===1&&settled&&settled.x===m.x&&settled.y===m.y&&
      settled.z===z&&settled.yaw===yaw&&settled.size===m.size&&
      settled.fallenAt===m.fallenAt)return buf.batch;
    const [start,n]=model.clips[key],frame=start+(n-1)*u;
    const k=Math.min(start+n-2,Math.floor(frame)),a=k*stride,alpha=frame-k;
    const pts=buf.points,M=buf.palette,out=buf.batch.data;
    for(let i=0;i<stride;i++)M[i]=mat[a+i]+(mat[a+stride+i]-mat[a+i])*alpha;
    const sz=m.size*spec.height,sn=Math.sin(yaw),cs=Math.cos(yaw);
    const hit=key==='Death'?0:clamp((m.flash||0)/.32);
    const flinch=quiet?0:smooth((1-hit)/.2)*smooth(hit/.8);
    const leap=key==='Attack'&&!m.casting;
    const wind=leap&&m.wind?clamp(1-m.wind/(m.duration||.58)):0;
    const recovery=leap&&!m.wind?clamp(m.recovery/.46):0;
    const stopped=m.outcome==='parry'||m.outcome==='block'||m.outcome==='ward';
    const launch=smooth((wind-.48)/.52);
    const drive=launch+(stopped?smooth((recovery-.47)/.53):smooth(recovery));
    const coil=smooth(wind/.46)*(1-launch);
    const bounce=stopped?smooth((1-recovery)/.29)*smooth(recovery/.71):0;
    // Wolf snouts extend well past the rig origin. Centre each pack on
    // its own body and keep the leap short enough to see the jaws close.
    const wolf=spec.model==='Wolf',rat=spec.model==='Rat';
    const center=rat?.59:wolf?.39:.13;
    const reach=sz*(wolf?.74:rat?1.19:1.69);
    const room=(m.strikeDistance??2.1)-reach-(wolf?.55:.38);
    const jump=(wolf?.35:.18)*Math.sin(Math.PI*.79*drive)+.08*bounce;
    const thrust=drive*Math.max(-.25,Math.min(.39,room))-.16*coil-.19*bounce;
    const retreat=.17*flinch;
    const sway=.09*flinch*(m.hitSide||.45)+.1*bounce;
    if(wolf&&(coil||bounce||flinch)){
      wolfPose(M,.15*coil+.055*bounce,.16*coil+.73*bounce+.61*flinch*(m.hitSide||.45));
    }
    for(let i=0,q=0;i<xyz.length;i+=3,q+=4){
      const x=xyz[i],y=xyz[i+1],z0=xyz[i+2];
      let dx=0,dy=0,dz=0,total=0;
      for(let j=q;j<q+4;j++){
        const w=weight[j];
        if(!w)continue;
        const b=12*bone[j];total+=w;
        dx+=w*(M[b]*x+M[b+1]*y+M[b+2]*z0+M[b+3]);
        dy+=w*(M[b+4]*x+M[b+5]*y+M[b+6]*z0+M[b+7]);
        dz+=w*(M[b+8]*x+M[b+9]*y+M[b+10]*z0+M[b+11]);
      }
      const side=sz*(dx/total+sway),fwd=sz*(dz/total-center-retreat)+thrust;
      pts[i]=m.x+cs*side+sn*fwd;
      pts[i+1]=m.y+sn*side-cs*fwd;
      pts[i+2]=z+sz*dy/total+jump;
    }
    let x=0,y=0,h=0;
    for(const i of model.face){x+=pts[i];y+=pts[i+1];h+=pts[i+2];}
    const faceCount=model.face.length;
    m.muzzle.x=x/faceCount;m.muzzle.y=y/faceCount;m.muzzle.z=h/faceCount;
    // Hand-painted highlights on the upward planes and warm rim on the flanks.
    for(let i=0,j=0;i<tri.length;i+=4){
      const v=3*tri[i],b=3*tri[i+1],c=3*tri[i+2],idx=tri[i+3];
      const x=pts[b]-pts[v],y=pts[b+1]-pts[v+1],h=pts[b+2]-pts[v+2];
      const X=pts[c]-pts[v],Y=pts[c+1]-pts[v+1],H=pts[c+2]-pts[v+2];
      const nx=y*H-h*Y,ny=h*X-x*H,nz=x*Y-y*X;
      const l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;
      const shine=spec.model==='Spider'?idx===1:idx>1;
      const shade=shine?1.4:1.07+.63*(.77*nz+.35*ny-.51*nx)/l;
      const color=spec.colors[idx];
      const r=color[0]*shade+hit*.77,g=color[1]*shade*(1-hit*.66),blue=color[2]*shade*(1-hit*.7);
      for(let t=0;t<3;t++){
        const p=3*tri[i+t],q=5*tri[i+t];
        out[j++]=pts[p];out[j++]=pts[p+1];out[j++]=pts[p+2];
        out[j++]=coat[q];out[j++]=coat[q+1];
        out[j++]=r*(idx?1:coat[q+2]);
        out[j++]=g*(idx?1:coat[q+3]);
        out[j++]=blue*(idx?1:coat[q+4]);
      }
    }
    buf.batch.revision=(buf.batch.revision||0)+1;
    buf.batch.settled=key==='Death'&&u===1;
    buf.settledAt=buf.batch.settled?{x:m.x,y:m.y,z,yaw,size:m.size,fallenAt:m.fallenAt}:null;
    return buf.batch;
  }
  root.MacarCreatures={draw,animation,clips};
})(globalThis);
