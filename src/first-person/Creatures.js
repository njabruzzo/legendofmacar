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
    spiderQueen:{model:'Spider',height:.62,contact:10/15,colors:[[.48,.14,.35],[2.5,.97,.18],
      [.047,.016,.053],[.94,.26,.08],[1.63,1.24,.73],[2.59,2.28,1.76],[.31,.083,.21]]},
    spiderLord:{model:'Spider',height:.65,contact:10/15,colors:[[.32,.45,.31],[1.32,2.38,.36]]},
    warg:{model:'Wolf',height:1.04,contact:8/27,colors:[[.25,.29,.44],[.48,.42,.49],[2.4,.38,.06],[.06,.05,.06],[.05,.03,.03],[2.68,.5,.18],[2.1,1.7,1.5],
      [.13,.028,.034],[.6,.47,.4],[.91,.91,.89],[.53,.47,.4]]},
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
  // JavaScript remainder is signed; a restored negative phase must never
  // index frames belonging to the previous clip. Reject non-finite cycles.
  function loopPhase(cycles){
    if(!Number.isFinite(cycles))return 0;
    const fraction=cycles%1;
    if(fraction>=0)return fraction;
    // Tiny negative offsets can round to exactly 1 when wrapped.
    const wrapped=fraction+1;
    return wrapped===1?0:wrapped;
  }
  function animation(m,time,quiet){
    const spec=clips[m.key],model=read(spec.model);
    if(m.fallenAt!=null)return ['Death',quiet?1:clamp((time-m.fallenAt)/model.clips.Death[2])];
    if(quiet)return ['Idle',0];
    if(m.wind>0)return ['Attack',spec.contact*clamp(1-m.wind/(m.duration||.58))];
    if(m.recovery>0)return ['Attack',1-(1-spec.contact)*clamp(m.recovery/.46)];
    if(m.flash>0&&model.clips.Flinch)return ['Flinch',clamp(1-m.flash/.32)];
    if(!m.walking)return ['Idle',loopPhase((time+(m.phase||0))/model.clips.Idle[2])];
    const key=m.mode==='chase'&&model.clips.Run?'Run':'Walk';
    // Subtract twice because total travel already includes the retreat.
    const strideDistance=(m.travelled||0)-2*(m.backstepDistance||0);
    return [key,loopPhase(strideDistance/(m.size*(key==='Run'?1.31:.85))+(m.phase||0))];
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
  // The packed wolf has a sealed muzzle. Only wargs bare their teeth.
  // Extend a private copy once so ordinary wolves and hounds keep their rig.
  function wargMesh(wolf){
    const head=7,bind=wolf.clips.Idle[0]*wolf.stride+head*12;
    const M=wolf.mat,xyz=[...wolf.xyz],rest=[...wolf.rest],tri=[...wolf.tri];
    const jaw=new Set([448,459,534,428,553,416,566,442,460,540]);
    // In the idle head frame, local -Y points forward and +Z points up.
    const forward=z=>(z-M[bind+11])/M[bind+9];
    const height=y=>(y-M[bind+7])/M[bind+6];
    function point(x,y,z,moving=false){
      const i=xyz.length/3;
      xyz.push(x/M[bind],forward(z),height(y));
      rest.push(x*16000,y*16000,z*16000);
      if(moving)jaw.add(i);
      return i;
    }
    // The original triangles bridging lip to chin become the inside of
    // the mouth as the chin swings down. Leave the nose contact untouched.
    const lip=new Set([401,411,438,456,544,571,581]);
    for(let k=0;k<tri.length;k+=4){
      const face=tri.slice(k,k+3);
      if(face.some(i=>jaw.has(i))&&face.some(i=>lip.has(i)))tri[k+3]=7;
    }
    for(const side of [-1,1]){
      const p=(x,y,z,moving)=>point(side*x,y,z,moving);
      const face=(a,b,c,tint)=>tri.push(a,side>0?b:c,side>0?c:b,tint);
      const quad=(a,b,c,d,tint)=>{face(a,b,c,tint);face(a,c,d,tint);};
      const hinge=p(.048,.737,.883);
      const top=p(0,.741,.962),corner=p(.042,.744,.948);
      const edge=p(.034,.718,.938,true),front=p(0,.720,.953,true);
      const base=p(.024,.692,.915,true),chin=p(0,.688,.920,true);
      quad(top,corner,edge,front,7);
      face(corner,hinge,edge,7);
      quad(front,edge,base,chin,8);
      face(edge,hinge,base,8);
      // Ivory canines curve inward, with a warm shadow on the outer facet.
      const inner=p(.019,.745,.960),outer=p(.046,.746,.946),back=p(.032,.739,.927);
      const ridge=p(.036,.716,.957),tip=p(.030,.677,.941);
      face(inner,outer,ridge,9);
      face(inner,ridge,tip,9);
      face(outer,tip,ridge,10);
      face(outer,back,tip,10);
      face(back,inner,tip,10);
    }
    const bone=new Uint8Array(xyz.length/3*4),weight=new Uint8Array(bone.length);
    const hinged=new Uint8Array(xyz.length/3);
    for(const i of jaw)hinged[i]=1;
    bone.set(wolf.bone);weight.set(wolf.weight);
    for(let i=wolf.bone.length;i<bone.length;i+=4){bone[i]=head;weight[i]=255;}
    return {...wolf,coat:null,xyz:Float32Array.from(xyz),rest:Int16Array.from(rest),
      tri:Uint16Array.from(tri),bone,weight,jaw:hinged,hingeY:forward(.839),hingeZ:height(.732)};
  }
  // Fit the queen's chitin and hooked fangs to the Spider head bone. Work
  // in the bind frame, where local -Y faces forward and +Z is up.
  function queenMesh(spider){
    const xyz=[...spider.xyz],rest=[...spider.rest],tri=[...spider.tri];
    const head=26,scale=51,fang=new Set(),fangSockets=[],fangRoots=[],crest=[];
    for(let i=0;i<xyz.length/3;i++){
      if(spider.bone[i*4]===head&&Math.abs(xyz[3*i])*scale<.12&&
          xyz[3*i+2]*scale<.30&&-xyz[3*i+1]*scale>.32)fang.add(i);
    }
    for(const side of [-1,1]){
      function point(x,h,z,moving=false){
        const i=xyz.length/3;
        xyz.push(side*x/scale,-z/scale,h/scale);
        rest.push(side*x*16000,h*16000,z*16000);
        if(moving)fang.add(i);
        return i;
      }
      const face=(a,b,c,tint)=>tri.push(a,side>0?b:c,side>0?c:b,tint);
      const quad=(a,b,c,d,tint)=>{face(a,b,c,tint);face(a,c,d,tint);};
      // Curved ivory hooks with a dark root and a bevel along the blade.
      const ring=(x,h,z,r)=>[point(x-r,h,z,true),point(x,h,z+r,true),point(x+r,h,z,true),point(x,h,z-r,true)];
      const root=ring(.066,.30,.36,.063),base=ring(.072,.23,.399,.051);
      // Front of each bevel, below the eyes and attached to the moving hook.
      fangSockets.push(base[1]*3);
      fangRoots.push(root[1]*3);
      const bend=ring(.085,.181,.427,.026),tip=point(.014,.166,.461,true);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        // Plum on the inner socket keeps the joint visible after the venom glow fades.
        quad(root[i],root[j],base[j],base[i],i===0?6:i===1?3:2);
        quad(base[i],base[j],bend[j],bend[i],i===1?5:4);
        face(bend[i],bend[j],tip,i===1?5:4);
      }
      // Four smaller eyes nested under the crest.
      function lens(x,h,z,w,r,depth,tint){
        const l=point(x-w,h,z),b=point(x,h-r,z),u=point(x,h+r,z),v=point(x+w,h,z);
        const centre=point(x,h,z+depth);
        face(l,b,centre,tint);face(b,v,centre,tint);face(v,u,centre,tint);face(u,l,centre,tint);
      }
      for(const [x,h,z] of [[.043,.563,.207],[.172,.531,.182]]){
        lens(x,h,z,.037,.035,.025,3);
        lens(x,h,z+.015,.024,.023,.022,1);
      }
      // The ridge over each principal eye ties the crest into the face.
      const inside=point(.01,.495,.305),edge=point(.18,.556,.227);
      const ridge=point(.096,.538,.293),crown=point(.062,.591,.131);
      face(inside,edge,ridge,3);face(inside,ridge,crown,2);face(crown,ridge,edge,3);
      // The first five vertices form an independent plate over each eye.
      crest.push(xyz.length);
      for(const [x,h,z,k] of [[.097,.554,.196,.135],[.22,.478,.165,.11]]){
        const a=point(x-.059,h-.049,z),b=point(x+.045,h-.059,z-.015);
        const ridge=point(x+.046,h+.042,z+.028),back=point(x,h-.04,z-.15);
        const peak=point(x+k*.65,h+k,z-.086);
        face(a,b,ridge,3);face(a,ridge,peak,4);face(ridge,b,peak,3);
        face(a,peak,back,2);face(peak,b,back,3);face(back,b,a,2);
      }
    }
    const bone=new Uint8Array(xyz.length/3*4),weight=new Uint8Array(bone.length);
    bone.set(spider.bone);weight.set(spider.weight);
    for(let i=spider.bone.length;i<bone.length;i+=4){bone[i]=head;weight[i]=255;}
    const hooks=new Uint8Array(xyz.length/3);
    // Distinguish the original mandibles from the ivory hooks added above.
    for(const i of fang)hooks[i]=3*i<spider.xyz.length?1:2;
    const model={...spider,xyz:Float32Array.from(xyz),rest:Int16Array.from(rest),
      tri:Uint16Array.from(tri),bone,weight,hooks,fangSockets,fangRoots,crest,hingeX:.065/scale,hingeZ:.337/scale};
    // Pigment the existing lenses so the pupils never detach as the head
    // tips back. The two pairs have different radii in the bind pose.
    const coat=model.coat=markings(model,clips.spiderQueen);
    // Both legs in each pair share the same knee in the mirrored bind
    // pose. Idle height varies with the stride and would stripe one shin.
    const knees=[[.55,.61,.60],[.71,.95,.31],[.55,.61,-.54],[.74,.83,-.27]];
    for(let i=0;i<spider.xyz.length/3;i++){
      const joint=bone[4*i];
      if(joint>=24&&joint<=26)continue; // Keep the body and head markings.
      const q=5*i;
      // The final eight joints are the dark tips of the feet.
      let bronze=0,light=0;
      if(joint<24){
        const [x,h,z]=knees[Math.floor(joint/3)%4];
        const height=xyz[3*i+2]*scale;
        const distance=Math.hypot(Math.abs(xyz[3*i])*scale-x,height-h,-xyz[3*i+1]*scale-z);
        bronze=smooth((.13-distance)/.08)*(.62+.38*smooth((height-h+.04)/.08));
        light=smooth(height/h);
      }
      coat[q+2]=.21+.42*light+1.57*bronze;
      coat[q+3]=.36+1.32*light+2.76*bronze;
      coat[q+4]=.44+1.09*light-.81*bronze;
    }
    for(const i of spider.face){
      const x=Math.abs(xyz[i])*scale,inner=x<.157,r=inner ? .074 : .043;
      const u=(x-(inner ? .082 : .202))/r,v=(xyz[i+2]*scale-(inner ? .46 : .43))/r;
      const front=(-xyz[i+1]*scale-(inner ? .258 : .224))/r;
      // A dark limbal ring surrounds the amber iris. Keep the upper lid
      // in shadow and pick up warm reflected light below the pupil.
      const rim=smooth((front-.16)/.57);
      const iris=rim*smooth((u*u*5+v*v-.45)*5);
      const amber=iris*(.74-.29*v);
      // Both sides catch the same light, so only the glint uses signed X.
      const glint=front>.5?clamp(1.27-Math.hypot(Math.sign(xyz[i])*u+.186,v-.34)*5):0;
      const j=i/3*5;
      coat[j+2]=.015+.73*amber+.91*glint;
      coat[j+3]=.012+amber*(.91-.52*v)+1.88*glint;
      coat[j+4]=.12+amber*.35+9*glint;
    }
    return model;
  }
  // Straighten the forelegs and raise the thorax as the queen closes.
  // The head and both hooks rise as a rigid unit. Lower leg weights taper
  // down to zero at the feet, keeping the stance planted.
  function queenPose(M,sz,jump,distance,blend,rise){
    const head=26*12;
    const eyes=(M[head+7]+(.45*M[head+6]-.24*M[head+5])/51)*sz+jump;
    const lift=(blend*.57*smooth((1.56-eyes)/.74)*smooth((4-distance)/1.9)+rise)/sz;
    for(let i=0;i<24;i+=3){
      M[i*12+7]+=lift*.82;
      M[(i+1)*12+7]+=lift*.38;
    }
    M[24*12+7]+=lift*.3;
    M[25*12+7]+=lift*.68;
    M[head+7]+=lift;
    return blend*1.60*smooth((2.84-distance)/2.42);
  }
  let warg,queen;
  function draw(m,z,time,quiet,yaw,distance=Infinity,viewYaw=yaw,hookPitch=0,lookPitch=0){
    const spec=clips[m.key];
    if(!spec)return;
    const model=m.key==='warg'?(warg??=wargMesh(read('Wolf'))):
      m.key==='spiderQueen'?(queen??=queenMesh(read('Spider'))):read(spec.model);
    const {mat,stride,tri,xyz,bone,weight}=model;
    const coat=model.coat??=markings(model,spec);
    let buf=buffers.get(m);
    // A repaired or replaced creature key may use a different mesh, palette,
    // or tint. Never reuse the preceding variant's buffers or pose cache.
    if(!buf||buf.key!==m.key){
      buf={key:m.key,points:new Float32Array(xyz.length),palette:new Float32Array(stride),
        batch:{key:'pelt',data:new Float32Array(tri.length*6)}};
      if(model.fangSockets){
        buf.batch.fangs=model.fangSockets.map(()=>({}));
        buf.batch.fangRoots=model.fangRoots.map(()=>({}));
      }
      buffers.set(m,buf);
      // Render-only state must stay out of encounter saves.
      Object.defineProperty(m,'muzzle',{value:{},configurable:true});
    }
    const [key,u]=animation(m,time,quiet);
    const hit=key==='Death'?0:clamp((m.flash||0)/.32);
    // Cool grazing light separates distant spider legs from the stone floor.
    // Keep the eyes, impact flash and fallen bodies in their original colors.
    const rim=m.key==='spider'&&key!=='Death'&&Number.isFinite(distance)&&Number.isFinite(viewYaw)
      ?smooth((distance-3)/7)*(1-hit):0;
    // Reduced motion fixes living actors at the idle pose. Reuse the
    // mesh until its transform, tint, rim lighting or brace changes.
    const fixed=quiet&&key==='Idle',cached=buf.quietAt;
    if(fixed&&cached&&cached.x===m.x&&cached.y===m.y&&cached.z===z&&
      cached.yaw===yaw&&cached.size===m.size&&cached.hit===hit&&
      cached.rim===rim&&(!rim||cached.viewYaw===viewYaw)&&
      (!model.hooks||cached.distance===distance&&cached.viewYaw===viewYaw))
      return buf.batch;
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
    const strikeDistance=Number.isFinite(m.strikeDistance)&&m.strikeDistance>=0?m.strikeDistance:2.1;
    const room=strikeDistance-reach-(wolf?.55:.38);
    const jump=(wolf?.35:.18)*Math.sin(Math.PI*.79*drive)+.08*bounce;
    // On compact screens curl the hooks above the action bar. A Pounce
    // committed at 2.52 m can still hit a retreating player at 3.02 m.
    // Ease back to the normal rig with the head brace at 4 m.
    const bite=hookPitch&&model.hooks&&leap&&m.attack==='Pounce'?smooth((4-distance)/.98):0;
    const curl=hookPitch*bite*smooth(wind?(wind-.43)/.41:recovery/.72);
    // Fan the two inner plates outward as a tracked leap reaches the
    // compact warning. The eyes and bite keep their original positions.
    const fold=curl&&.56*clamp(curl)*smooth((distance-2.52)/.43)*smooth(-lookPitch/.09);
    const foldSin=fold&&Math.sin(fold),foldCos=fold&&Math.cos(fold);
    // Pull back along the line of sight, independent of the locked pounce
    // direction. Ease the stance back to the true position during the fall.
    let origin=m;
    if(model.hooks){
      const blend=key==='Death'?1-smooth((u-.34)/.66):1;
      // Let the Queen reach up as a retreating player leaves her close
      // stance. At point-blank range her crest already fills the frame.
      // Looking down already brings the bite above the controls.
      const rise=.17*curl*smooth((distance-2.35)/.6)*smooth(1+lookPitch/.09);
      const brace=distance<4&&blend ? queenPose(M,sz,jump,distance,blend,rise) : 0;
      origin=buf.batch.stance??={};
      origin.x=m.x-Math.sin(viewYaw)*brace;
      origin.y=m.y+Math.cos(viewYaw)*brace;
    }
    const thrust=drive*Math.max(-.25,Math.min(.39,room))-.16*coil-.19*bounce;
    const retreat=.17*flinch;
    const sway=.09*flinch*(m.hitSide||.45)+.1*bounce;
    if(wolf&&(coil||bounce||flinch)){
      wolfPose(M,.15*coil+.055*bounce,.16*coil+.73*bounce+.61*flinch*(m.hitSide||.45));
    }
    // Open on the crouch, snap shut into contact, stay shut on recoil.
    const gape=model.jaw||model.hooks ? .69*smooth(wind/.55)*smooth((1-wind)/.24):0;
    const turn=curl&&curl*(1+.085*smooth((1.3-distance)/.7));
    const curlSin=turn&&Math.sin(turn),curlCos=turn&&Math.cos(turn);
    // The mandibles share edges with the face, so open them less as
    // they tuck under the chin. Keep the outer blades at full gape.
    const innerGape=gape*(1-.4*Math.min(1,3*bite)),tuck=-curl*1.087;
    const innerSin=bite&&Math.sin(innerGape),innerCos=bite&&Math.cos(innerGape);
    const tuckSin=tuck&&Math.sin(tuck),tuckCos=tuck&&Math.cos(tuck);
    const jawSin=Math.sin(gape),jawCos=Math.cos(gape);
    for(let i=0,q=0;i<xyz.length;i+=3,q+=4){
      let x=xyz[i],y=xyz[i+1],z0=xyz[i+2];
      if(gape&&model.hooks?.[i/3]){
        const side=Math.sign(x),dx=Math.abs(x)-model.hingeX,dz=z0-model.hingeZ;
        const inner=bite&&model.hooks[i/3]===1;
        const sine=inner?innerSin:jawSin,cosine=inner?innerCos:jawCos;
        x=side*(model.hingeX+dx*cosine-dz*sine);
        z0=model.hingeZ+dx*sine+dz*cosine;
      }
      if(curl&&model.hooks[i/3]){
        const inner=model.hooks[i/3]===1;
        const pivot=(inner ? .39 : .26)/51,axis=(inner ? .339 : .265)/51;
        const sine=inner?tuckSin:curlSin,cosine=inner?tuckCos:curlCos;
        const f=-y-pivot,h=z0-axis;
        y=-(pivot+f*cosine-h*sine);
        z0=axis+f*sine+h*cosine;
      }
      if(fold&&((i>=model.crest[0]&&i<model.crest[0]+15)||(i>=model.crest[1]&&i<model.crest[1]+15))){
        const f=Math.abs(x)-.097/51,h=z0-.554/51;
        x=Math.sign(x)*(.097/51+f*foldCos+h*foldSin);
        z0=.554/51-f*foldSin+h*foldCos;
      }
      if(gape&&model.jaw?.[i/3]){
        const dy=y-model.hingeY,dz=z0-model.hingeZ;
        y=model.hingeY+dy*jawCos-dz*jawSin;
        z0=model.hingeZ+dy*jawSin+dz*jawCos;
      }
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
      pts[i]=origin.x+cs*side+sn*fwd;
      pts[i+1]=origin.y+sn*side-cs*fwd;
      pts[i+2]=z+sz*dy/total+jump;
    }
    // The brood's death somersault scales to a two-metre leap on the
    // queen. Limit its airborne travel and land on the tips of the crest.
    if(model.hooks&&key==='Death'){
      let floor=Infinity;
      for(let i=2;i<pts.length;i+=3)floor=Math.min(floor,pts[i]);
      const air=floor-z,correction=clamp(air/.12)*.12-air;
      for(let i=2;i<pts.length;i+=3)pts[i]+=correction;
    }
    if(model.fangSockets)for(let i=0;i<model.fangSockets.length;i++){
      const at=model.fangSockets[i],socket=buf.batch.fangs[i];
      socket.x=pts[at];socket.y=pts[at+1];socket.z=pts[at+2];
      const j=model.fangRoots[i],base=buf.batch.fangRoots[i];
      base.x=pts[j];base.y=pts[j+1];base.z=pts[j+2];
    }
    let x=0,y=0,h=0;
    for(const i of model.face){x+=pts[i];y+=pts[i+1];h+=pts[i+2];}
    const faceCount=model.face.length;
    m.muzzle.x=x/faceCount;m.muzzle.y=y/faceCount;m.muzzle.z=h/faceCount;
    const vx=rim?Math.sin(viewYaw):0,vy=rim?-Math.cos(viewYaw):0;
    // Leave a trace of each brood's eye colour after the fall. The Queen
    // has painted irises and glints that need a separate tint below.
    const fade=key==='Death'&&spec.model==='Spider'?smooth(u):0;
    const eyeFade=model.hooks?fade:0;
    const shineGain=model.hooks?1.4:1.4-1.32*fade;
    // Hand-painted highlights on the upward planes and warm rim on the flanks.
    for(let i=0,j=0;i<tri.length;i+=4){
      const v=3*tri[i],b=3*tri[i+1],c=3*tri[i+2],idx=tri[i+3];
      const x=pts[b]-pts[v],y=pts[b+1]-pts[v+1],h=pts[b+2]-pts[v+2];
      const X=pts[c]-pts[v],Y=pts[c+1]-pts[v+1],H=pts[c+2]-pts[v+2];
      const nx=y*H-h*Y,ny=h*X-x*H,nz=x*Y-y*X;
      const l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;
      const shine=spec.model==='Spider'?idx===1:idx>1;
      let shade=shine?shineGain:1.07+.63*(.77*nz+.35*ny-.51*nx)/l;
      // Roll off the Queen's lit ivory bevels before the torch washes out
      // their texture. Keep the shadow side and the shared crest tint intact.
      if(idx===5&&model.hooks&&shade>.65){
        const light=shade-.65;
        shade=.65+light/(1+5*light);
      }
      const color=spec.colors[idx],tinted=!idx||(idx===1&&model.hooks);
      let r=color[0]*shade+hit*.77,g=color[1]*shade*(1-hit*.66),blue=color[2]*shade*(1-hit*.7);
      if(eyeFade&&idx===1){
        r+=(.12-r)*eyeFade;
        g+=(.045-g)*eyeFade;
        blue+=(.022-blue)*eyeFade;
      }
      if(rim&&idx===0){
        const facing=(nx*vx+ny*vy)/l;
        const edge=rim*(1-facing*facing);
        r+=.58*edge;g+=1.18*edge;blue+=1.54*edge;
      }
      for(let t=0;t<3;t++){
        const p=3*tri[i+t],q=5*tri[i+t];
        out[j++]=pts[p];out[j++]=pts[p+1];out[j++]=pts[p+2];
        out[j++]=coat[q];out[j++]=coat[q+1];
        out[j++]=r*(tinted?coat[q+2]:1);
        out[j++]=g*(tinted?coat[q+3]:1);
        out[j++]=blue*(tinted?coat[q+4]:1);
      }
    }
    buf.quietAt=fixed?{x:m.x,y:m.y,z,yaw,size:m.size,hit,rim,distance,viewYaw}:null;
    buf.batch.revision=(buf.batch.revision||0)+1;
    buf.batch.settled=key==='Death'&&u===1;
    buf.settledAt=buf.batch.settled?{x:m.x,y:m.y,z,yaw,size:m.size,fallenAt:m.fallenAt}:null;
    return buf.batch;
  }
  root.MacarCreatures={draw,animation,clips};
})(globalThis);
