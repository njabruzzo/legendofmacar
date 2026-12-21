/* Camera-space maul rig. Both grips are attached to one rigid shaft; the
 * simulation and view share the contact time. No animation state is hidden
 * in the renderer, so pause, reduced motion and replay are deterministic. */
(function(root){
  'use strict';
  const timing=Object.freeze({duration:.57,cast:.74,contact:.20,dig:.42});
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  const rest=[980,716,-.32],altarRest=[1015,716,.25],raised=[1000,680,.34],contact=[670,688,-.05],follow=[570,677,-.48],guard=[1180,620,-1.12];
  const mix=(a,b,t)=>{
    const weight=smooth(t);
    return [a[0]+(b[0]-a[0])*weight,a[1]+(b[1]-a[1])*weight,a[2]+(b[2]-a[2])*weight];
  };
  const point=(rig,x,y)=>({x:rig.x+x*Math.cos(rig.angle)-y*Math.sin(rig.angle),y:rig.y+x*Math.sin(rig.angle)+y*Math.cos(rig.angle)});
  // Keep the wall-directed stroke rigid and within the articulated arm reach.
  // Most aims need no correction; shorten only an unreachable adjustment.
  function aimPose(rig,dx,dy,turn,weight){
    const reachable=amount=>{
      const c=Math.cos(turn*amount),s=Math.sin(turn*amount);
      return rig.grips.every((hand,i)=>{
        const u=hand.x-rig.x,v=hand.y-rig.y;
        const x=rig.x+dx*amount+c*u-s*v,y=rig.y+dy*amount+s*u+c*v;
        const reach=Math.hypot(((x-armCenterX)*1.3-((i===0?450:1240)-armCenterX))/armLens,
          ((y-armCenterY)*1.3-(1080-armCenterY))/armLens,.3);
        return reach<1.199;
      });
    };
    if(!reachable(weight)){
      // The unadjusted authored pose is reachable. Keep a feasible lower
      // bound while finding a nearby reachable point along the aim path.
      let low=0,high=weight;
      for(let i=0;i<12;i++){
        const mid=(low+high)/2;
        if(reachable(mid))low=mid;else high=mid;
      }
      weight=low;
    }
    const angle=turn*weight,cs=Math.cos(angle),sn=Math.sin(angle);
    for(const part of [rig.pommel,rig.head,...rig.grips]){
      const x=part.x-rig.x,y=part.y-rig.y;
      part.x=rig.x+dx*weight+cs*x-sn*y;
      part.y=rig.y+dy*weight+sn*x+cs*y;
    }
    rig.x+=dx*weight;rig.y+=dy*weight;rig.angle+=angle;
  }
  function scoop(idle,digging,quiet){
    const t=1-(digging%timing.dig)/timing.dig;
    const depth=t<.36?smooth(t/.36):smooth((1-t)/.64);
    return mix(idle,[832,695,-.94],quiet?depth*.08:depth);
  }
  function pose({rite=false,remaining=0,digging=0,interruptedDig=0,blocking=false,casting=false,time=0,walk=0,sway=0,quiet=false}={}){
    const idle=rite?mix(rest,altarRest,rite):rest;
    let p=idle,phase='idle';
    if(remaining>0&&!casting){
      const elapsed=clamp((timing.duration-remaining)/timing.duration)*timing.duration;
      if(elapsed<.12){phase='windup';p=mix(idle,raised,elapsed/.12);}
      else if(elapsed<timing.contact){phase='release';p=mix(raised,contact,(elapsed-.12)/(timing.contact-.12));}
      else if(elapsed<.28){phase='contact';p=mix(contact,follow,(elapsed-timing.contact)/.08);}
      else {phase='recovery';p=mix(follow,idle,(elapsed-.28)/(timing.duration-.28));}
      // Keep the contact pose readable without a large screen-space sweep.
      if(quiet)p=mix(idle,contact,.12*Math.sin(Math.PI*elapsed/timing.duration));
    }else if(casting&&remaining>0&&remaining<timing.cast){
      // Absorb the rune discharge through both grips without crossing the reticle.
      const elapsed=timing.cast-remaining;
      const brace=elapsed<.16?elapsed/.16:remaining/(timing.cast-.16);
      p=mix(idle,[966,684,-.4],quiet?brace*.16:brace);
      phase='brace';
    }else if(digging>0&&remaining<=0){
      // A short downward scoop is separate from a combat swing.
      // Each accepted dig adds one stroke without restarting the current one.
      p=scoop(idle,digging,quiet);
      phase='dig';
    }
    if(interruptedDig>0&&remaining>0){
      // Meet the regular windup before release without delaying contact.
      const elapsed=(casting?timing.cast:timing.duration)-remaining;
      if(elapsed<.12)p=mix(scoop(idle,interruptedDig,quiet),p,elapsed/.12);
    }
    // Blend from the current stroke throughout the 120 ms guard transition.
    if(blocking){
      p=mix(p,guard,Number(blocking));
      if(remaining<=0)phase='guard';
    }
    const rig={x:p[0]+(quiet?0:sway*7),y:p[1]+(quiet?0:walk*5+Math.sin(time*1.5)*2),angle:p[2],phase};
    // All four shaft anchors share the same rigid transform.
    const c=Math.cos(rig.angle),s=Math.sin(rig.angle);
    const onShaft=y=>({x:rig.x+0*c-y*s,y:rig.y+0*s+y*c});
    rig.grips=[onShaft(-215),onShaft(-100)];
    // Tuck the rear elbow as guard rises so the pommel clears the bracer.
    if(blocking)rig.grips[1].guard=smooth(Number(blocking));
    rig.head=onShaft(-390);rig.pommel=onShaft(0);
    return rig;
  }
  function polygon(ctx,vertices,fill,stroke='#171416',width=2){
    ctx.beginPath();vertices.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
    ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  // Round the skin outline without changing the rigid grip anchors. Each
  // corner stays inside its original edge pair, including the fingertips.
  function roundedSkin(ctx,vertices,fill,stroke='#422820',width=1.3,t=.22){
    const n=vertices.length;
    ctx.beginPath();
    for(let i=0;i<n;i++){
      const [x,y]=vertices[i],prev=vertices[(i+n-1)%n],next=vertices[(i+1)%n];
      const ax=x+(prev[0]-x)*t,ay=y+(prev[1]-y)*t;
      const bx=x+(next[0]-x)*t,by=y+(next[1]-y)*t;
      if(i===0)ctx.moveTo(ax,ay);else ctx.lineTo(ax,ay);
      ctx.quadraticCurveTo(x,y,bx,by);
    }
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  // The elbows trail their respective grips toward opposite sides of the
  // camera. Reach changes the apparent length of the bracer as the arms turn.
  function shoulderAnchor(left){
    return {x:left?450:1240,y:1080};
  }
  function projectedForearm(hand,left){
    const side=left?-1:1,shoulder=shoulderAnchor(left);
    const sx=shoulder.x-hand.x,sy=shoulder.y-hand.y;
    // Resolve a two-segment projected limb against the fixed shoulder.
    // Preserve the original outward bend as a preference, not a free
    // translating elbow. Bound it so the sleeve cannot stretch sideways.
    const preferredX=side*150+((left?270:1120)-hand.x)*.24;
    const preferredY=172+(610-hand.y)*.32;
    const reachSquared=sx*sx+sy*sy;
    const bend=reachSquared>0?
      side*Math.max(.07,Math.min(.24,side*(preferredX*sy-preferredY*sx)/reachSquared)):0;
    const dx=.47*sx+bend*sy,dy=.47*sy-bend*sx;
    const elbow={x:hand.x+dx,y:hand.y+dy};
    return {elbow,length:Math.hypot(dx,dy),angle:Math.atan2(-dx,dy)};
  }
  // Fixed camera-space bone lengths with an outward elbow pole. Keep
  // shoulder and maul grip targets fixed; outside the authored reach
  // envelope preserve grip contact using the legacy projected fallback.
  function forearm(hand,left){
    const shoulderX=((left?450:1240)-armCenterX)/armLens;
    const shoulderY=(1080-armCenterY)/armLens;
    const wristX=(hand.x-armCenterX)*1.3/armLens;
    const wristY=(hand.y-armCenterY)*1.3/armLens;
    const dx=wristX-shoulderX,dy=wristY-shoulderY,dz=1.3-1;
    const reach=Math.hypot(dx,dy,dz),upper=.62,lower=.58;
    if(reach<=Math.abs(upper-lower)+1e-6||reach>=upper+lower-1e-6)
      return projectedForearm(hand,left);
    const ax=dx/reach,ay=dy/reach,az=dz/reach;
    const along=(upper*upper-lower*lower+reach*reach)/(2*reach);
    const bend=Math.sqrt(Math.max(0,upper*upper-along*along));
    // More depth/downward bias reduces portrait elbow flare while retaining
    // outward bends. Scalar math avoids temporary vectors in each grip solve.
    // Bias the pole into camera depth near the lateral crop. Preserve
    // fixed bone lengths and the established rear-elbow tuck at full guard.
    const guard=hand.guard||0;
    const edge=left?smooth((650-hand.x)/250):smooth((hand.x-970)/200)*(1-guard);
    // Keep the rear elbow visibly bent when the hand crosses the body.
    // Ease the pole upward without moving the wrist or shoulder anchors.
    const across=left?0:smooth((900-hand.x)/370);
    const px=left?-1:1-.5*guard,py=.65-.45*across,pz=.6+.65*edge;
    const alignment=px*ax+py*ay+pz*az;
    const nx=px-alignment*ax,ny=py-alignment*ay,nz=pz-alignment*az;
    const normalLength=Math.hypot(nx,ny,nz);
    if(normalLength<1e-6)return projectedForearm(hand,left);
    const scale=bend/normalLength;
    const jointX=shoulderX+ax*along+nx*scale;
    const jointY=shoulderY+ay*along+ny*scale;
    const z=1+az*along+nz*scale;
    const x=armCenterX+armLens*jointX/z,y=armCenterY+armLens*jointY/z;
    const ex=x-hand.x,ey=y-hand.y;
    return {elbow:{x,y,z},length:Math.hypot(ex,ey),angle:Math.atan2(-ex,ey)};
  }
  function gradient(ctx,x0,y0,x1,y1,colors){
    const g=ctx.createLinearGradient(x0,y0,x1,y1);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  // The upper arms originate at fixed camera-relative shoulders. Moving
  // the grip must not drag the torso sideways with it during a strike.
  // Cross-sections remain perpendicular to each projected upper arm.
  function sleeveGeometry(elbow,left){
    const shoulder=shoulderAnchor(left);
    const dx=shoulder.x-elbow.x,dy=shoulder.y-elbow.y;
    const length=Math.hypot(dx,dy);
    // When the elbow projects onto the shoulder, the upper sleeve still
    // has depth. Match the transverse basis used by limbMesh so the
    // cloth gradient remains finite instead of producing NaN endpoints.
    const nx=length===0?1:dy/length,ny=length===0?0:-dx/length;
    return {near:[elbow.x-nx*60,elbow.y-ny*60],
      far:[elbow.x+nx*60,elbow.y+ny*60],
      shoulderNear:[shoulder.x-nx*85,shoulder.y-ny*85],
      shoulderFar:[shoulder.x+nx*85,shoulder.y+ny*85]};
  }
  // Experimental camera-space volumetric upper sleeve. Project a small
  // closed mesh with actual depth and normals onto the existing hand canvas.
  // Keep the established screen-space shoulder/elbow anchors and maul timing.
  const armLens=900,armCenterX=640,armCenterY=480;
  const armRingProfile=Object.freeze([[-.13,36],[0,60],[.22,69],[.56,88],[1,85]]);
  const armSides=12;
  const armRingSamples=Array.from({length:armSides},(_,i)=>{
    const theta=i*2*Math.PI/armSides;
    // All sleeve sections share the same elliptical profile.
    return [Math.cos(theta),.72*Math.sin(theta)];
  });
  const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const sub3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const unit3=([x,y,z])=>{
    const length=Math.hypot(x,y,z);
    return [x/length,y/length,z/length];
  };
  const unprojectArm=({x,y},z)=>[(x-armCenterX)*z/armLens,(y-armCenterY)*z/armLens,z];
  const projectArm=([x,y,z])=>[armCenterX+armLens*x/z,armCenterY+armLens*y/z];
  function upperArmMesh(elbow,left,includeNormals=true,outlineSlot){
    const shoulder=shoulderAnchor(left);
    const start=unprojectArm(elbow,elbow.z??1.35),end=unprojectArm(shoulder,1.0);
    return limbMesh(start,end,armRingProfile,1.3,1,includeNormals,outlineSlot);
  }
  // The padded forearm spans the wrist and elbow in the same camera space
  // as the skeletal upper arm. The final ring overlaps the elbow cap.
  const forearmProfile=Object.freeze([[.53,49],[.72,58],[.94,66],[1.08,49]]);
  function forearmMesh(hand,elbow,includeNormals=true,outlineSlot){
    return limbMesh(unprojectArm(hand,1.3),unprojectArm(elbow,elbow.z??1.35),
      forearmProfile,1.3,1.3,includeNormals,outlineSlot);
  }
  // Four bounded caches retain recently visible topology, never stale
  // projected points. A guard or swing often revisits an earlier mask.
  // Every authored limb has at most 50 faces, so a Number mask is exact.
  const contourCacheLimit=8;
  const limbContours=Array.from({length:4},()=>[]);
  // Index connectivity depends only on the authored ring count. Share
  // these private face descriptors across visibility-cache misses.
  const contourTopology=Object.fromEntries([armRingProfile.length,forearmProfile.length].map(ringCount=>{
    const faces=[];
    for(let k=0;k<ringCount-1;k++)for(let j=0;j<armSides;j++){
      const n=(j+1)%armSides,a=k*armSides,b=a+armSides;
      faces.push({points:[a+j,a+n,b+n,b+j]});
    }
    faces.push({points:Array.from({length:armSides},(_,i)=>armSides-1-i)});
    faces.push({points:Array.from({length:armSides},(_,i)=>(ringCount-1)*armSides+i)});
    return [ringCount,faces];
  }));
  function contourIndices(slot,ringCount,mask){
    const entries=limbContours[slot];
    for(let i=0;i<entries.length;i++){
      const entry=entries[i];
      if(entry.ringCount===ringCount&&entry.mask===mask){
        if(i>0){entries.splice(i,1);entries.unshift(entry);}
        return entry.loops;
      }
    }
    const faces=[];
    let bit=1;
    for(const face of contourTopology[ringCount]){
      if(Math.floor(mask/bit)%2)faces.push(face);
      bit*=2;
    }
    const loops=limbOutline(faces);
    entries.unshift({ringCount,mask,loops});
    if(entries.length>contourCacheLimit)entries.pop();
    return loops;
  }
  function limbMesh(start,end,profile,nearDepth,farDepth,includeNormals,outlineSlot){
    const delta=sub3(end,start),axis=unit3(delta);
    // A limb aimed straight along the camera axis has no XY perpendicular.
    // Choose a stable transverse basis rather than normalizing a zero vector.
    const u=axis[0]===0&&axis[1]===0?[1,0,0]:unit3([-axis[1],axis[0],0]);
    const v=cross3(axis,u);
    // Every cross section shares the same orientation; only its radius
    // and center change. Compute the elliptical directions once per limb.
    // A packed per-limb buffer avoids allocating a separate array for
    // each angular sample. Preserve full precision and operation order.
    const directions=new Float64Array(armSides*3);
    for(let i=0;i<armSides;i++){
      const [c,s]=armRingSamples[i],j=i*3;
      directions[j]=c*u[0]+s*v[0];
      directions[j+1]=c*u[1]+s*v[1];
      directions[j+2]=c*u[2]+s*v[2];
    }
    // Fixed-size rings and directly projected centers avoid transient
    // arrays and a second center pass. Keep every mesh independently owned.
    const centers=new Array(profile.length),rings=new Array(profile.length),faces=[];
    for(let k=0;k<profile.length;k++){
      const [t,width]=profile[k];
      const x=start[0]+t*delta[0],y=start[1]+t*delta[1],z=start[2]+t*delta[2];
      // Author the sleeve at a fixed reference depth. Its physical girth
      // must not grow as the elbow moves farther from the camera.
      const radius=width*(nearDepth+(farDepth-nearDepth)*t)/armLens;
      centers[k]=[armCenterX+armLens*x/z,armCenterY+armLens*y/z];
      const ring=new Array(armSides);
      for(let i=0,j=0;i<armSides;i++,j+=3){
        ring[i]=[x+radius*directions[j],y+radius*directions[j+1],z+radius*directions[j+2]];
      }
      rings[k]=ring;
    }
    // Project each shared ring vertex once, rather than once per visible face.
    const contourPaint=!includeNormals&&Number.isInteger(outlineSlot)&&outlineSlot>=0&&outlineSlot<limbContours.length;
    let mask=0,faceBit=1;
    const projections=contourPaint?null:new Map();
    function projected(vertex){
      let point=projections.get(vertex);
      if(!point){point=projectArm(vertex);projections.set(vertex,point);}
      return point;
    }
    function face(origin,a,b,d,cap){
      const bit=faceBit;
      if(contourPaint)faceBit*=2;
      // Face orientation does not depend on normal length. Cull before
      // normalizing; only visible faces need a unit normal.
      const ax=a[0]-origin[0],ay=a[1]-origin[1],az=a[2]-origin[2];
      const bx=b[0]-origin[0],by=b[1]-origin[1],bz=b[2]-origin[2];
      const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
      // The authored elliptical rings are parallel; each side quad is
      // planar. A point on the face gives the same facing as its centroid.
      // Retain the original centroid test for grazing angles, where roundoff
      // in the generated vertices could otherwise flip a visible edge.
      if(contourPaint&&d){
        const facing=nx*origin[0]+ny*origin[1]+nz*origin[2];
        if(Math.abs(facing)>1e-12){
          if(facing<0)mask+=bit;
          return;
        }
      }
      let cx=0,cy=0,cz=0;
      if(d){
        // Side faces are quads. Keep the same summation order and scale
        // by the exact binary fraction; caps still use the general loop.
        cx=origin[0]*.25+a[0]*.25+b[0]*.25+d[0]*.25;
        cy=origin[1]*.25+a[1]*.25+b[1]*.25+d[1]*.25;
        cz=origin[2]*.25+a[2]*.25+b[2]*.25+d[2]*.25;
      }else for(const vertex of cap){
        cx+=vertex[0]/cap.length;
        cy+=vertex[1]/cap.length;
        cz+=vertex[2]/cap.length;
      }
      if(nx*cx+ny*cy+nz*cz>=0)return; // back face
      if(contourPaint){mask+=bit;return;}
      // The compound silhouette renderer uses points only. Preserve normalized
      // normals for geometry inspection, without computing them in paint.
      const points=(d?[origin,a,b,d]:cap).map(projected);
      faces.push(includeNormals?{normal:unit3([nx,ny,nz]),points}:{points});
    }
    for(let k=0;k<rings.length-1;k++)for(let j=0;j<armSides;j++){
      const n=(j+1)%armSides;
      // Paint-only culling needs no temporary vertex array per quad.
      face(rings[k][j],rings[k][n],rings[k+1][n],rings[k+1][j]);
    }
    for(const cap of [rings[0].slice().reverse(),rings.at(-1)])
      face(cap[0],cap[1],cap[2],null,cap);
    if(contourPaint){
      const outline=contourIndices(outlineSlot,rings.length,mask).map(loop=>loop.map(index=>
        projectArm(rings[Math.floor(index/armSides)][index%armSides])));
      return {centers,rings,outline};
    }
    return {centers,rings,faces};
  }
  // Anchor the transverse cloth shading to the projected ring itself.
  // Fixed screen-space widths drift as the arm foreshortens in camera space.
  function ringShade(ctx,ring,colors){
    return gradient(ctx,...projectArm(ring[0]),...projectArm(ring[armSides/2]),colors);
  }
  function drawUpperArm(ctx,elbow,left){
    // The visible faces form a consistently wound silhouette. Fill them
    // as one compound path to avoid internal facet seams and per-face draws.
    // A transverse cloth gradient restores curved lighting across the sleeve.
    const mesh=upperArmMesh(elbow,left,false,left?0:1);
    const sleeve=ringShade(ctx,mesh.rings[1],['#251719','#502d25','#87513a','#512e25','#351f1b']);
    fillLimb(ctx,mesh,sleeve);
  }
  // Adjacent visible polygons have opposing shared edges. Cancel those
  // edges before filling/clipping, preserving the nonzero winding region
  // while avoiding internal Canvas path segments. Fall back for ambiguous
  // junctions rather than guessing how to connect their contours.
  function limbOutline(faces){
    const original=()=>faces.map(({points})=>points);
    const outgoing=new Map();
    for(const {points} of faces)for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      const reverse=outgoing.get(b);
      if(reverse){
        const index=reverse.indexOf(a);
        if(index!==-1){
          reverse.splice(index,1);
          if(!reverse.length)outgoing.delete(b);
          continue;
        }
      }
      const next=outgoing.get(a);
      if(next){
        if(next.includes(b))return original();
        next.push(b);
      }else outgoing.set(a,[b]);
    }
    if(!outgoing.size)return original();
    for(const next of outgoing.values())if(next.length!==1)return original();
    const loops=[];
    while(outgoing.size){
      const start=outgoing.keys().next().value,points=[];
      let point=start;
      do{
        const next=outgoing.get(point);
        if(!next)return original();
        points.push(point);
        outgoing.delete(point);
        point=next[0];
      }while(point!==start);
      if(points.length<3)return original();
      loops.push(points);
    }
    return loops;
  }
  function fillLimb(ctx,mesh,shade){
    ctx.beginPath();
    for(const points of mesh.outline??limbOutline(mesh.faces)){
      for(let i=0;i<points.length;i++){
        const [x,y]=points[i];
        if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.closePath();
    }
    ctx.fillStyle=shade;
    ctx.fill();
  }
  // Short creases gather on alternating sides of the padding. Measure along
  // the two projected cloth rings so the folds compress with the forearm.
  // Each row gives the start, control point, tip and crease depth.
  const folds=[
    [ .90,-.04, .66,.16,-.14,.35,.16],
    [-.92, .02,-.51,.56, .42,.49,.25],
    [ .96, .42, .38,.88,-.38,.79,.24],
    [ .86, .51, .61,.84, .10,.96,.13],
    [-.89, .54,-.70,.89,-.06,1.08,.16]
  ];
  function clothFolds(ctx,mesh,hand,left){
    const [,a,b]=mesh.centers;
    const start=Math.hypot(a[0]-hand.x,a[1]-hand.y);
    const span=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const edgePoint=projectArm(mesh.rings[1][0]);
    const width=Math.hypot(edgePoint[0]-a[0],edgePoint[1]-a[1])*(left?1:-1);
    // At full extension the sleeve is under tension. Use camera-space reach
    // so turning toward the viewer alone cannot deepen the creases.
    const reach=Math.hypot(...sub3(unprojectArm(hand,1.3),unprojectArm(shoulderAnchor(left),1)));
    const relief=span*(1-.56*smooth((reach-.76)/.44));
    for(const light of [false,true]){
      ctx.beginPath();
      for(const [x,y,cx,cy,u,v,depth] of folds){
        const x0=x*width,y0=start+y*span,x1=u*width,y1=start+v*span;
        const ax=(x0+2*cx*width)/3,bx=(x1+2*cx*width)/3;
        const ay=(y0+2*(start+cy*span))/3,by=(y1+2*(start+cy*span))/3;
        const offset=depth*relief*(light?-.4:2/3);
        ctx.moveTo(x0,y0);
        ctx.bezierCurveTo(ax,ay,bx,by,x1,y1);
        ctx.bezierCurveTo(bx,by+offset,ax,ay+offset,x0,y0);
        ctx.closePath();
      }
      ctx.fillStyle=light?'#ec995a23':'#1c101645';
      ctx.fill();
    }
  }
  // The rear plate can pass in front of the lower shaft during a guard
  // lift. Preserve the rigid weapon and both grips; only mask the part
  // of the terminal shaft covered by the projected plate silhouette.
  // Taper the rear shell to its glove, keeping the bevel, brass and depth
  // silhouette on the same contour as the visible iron.
  const rearInset=6;
  function bracerPlate(length,inset){
    const end=length*.64;
    const cuff=35-inset,flare=56-inset;
    return [[-cuff,32],[cuff,32],[flare,end],[0,end+17],[-flare,end]];
  }
  function pommelOcclusion(rig,arm){
    const hand=rig.grips[1],c=Math.cos(rig.angle),s=Math.sin(rig.angle);
    const a=arm.angle-rig.angle,ca=Math.cos(a),sa=Math.sin(a);
    const dx=hand.x-rig.x,dy=hand.y-rig.y,x=dx*c+dy*s,y=dy*c-dx*s;
    let points=bracerPlate(arm.length,rearInset).map(([u,v])=>[x+u*ca-v*sa,y+u*sa+v*ca]);
    // Clip the shaft and its shadow together all the way to the visible
    // cuff. A plate beginning at radius 32 cannot intersect the 18-unit
    // strip before sqrt(32² - 18²) > 26 units below the rear grip.
    for(const [axis,edge,sign] of [[0,-18,1],[0,18,-1],[1,-74,1],[1,12,-1]]){
      const clipped=[];
      for(let i=0;i<points.length;i++){
        const p=points[i],q=points[(i+1)%points.length];
        const dp=(p[axis]-edge)*sign,dq=(q[axis]-edge)*sign;
        if(dp>=0)clipped.push(p);
        if((dp>=0)!==(dq>=0)){
          const t=dp/(dp-dq);
          clipped.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);
        }
      }
      points=clipped;
      if(points.length<3)return [];
    }
    return points;
  }
  function paintOccludedWeapon(ctx,rig,arm){
    const mask=pommelOcclusion(rig,arm);
    if(!mask.length)return paintWeapon(ctx);
    ctx.save();ctx.beginPath();
    ctx.moveTo(-144,-480);ctx.lineTo(144,-480);
    ctx.lineTo(144,32);ctx.lineTo(-144,32);ctx.closePath();
    for(let i=0;i<mask.length;i++){
      const [x,y]=mask[i];
      if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.closePath();ctx.clip('evenodd');
    paintWeapon(ctx);ctx.restore();
  }
  function trim(ctx,y,w,h,brass){
    polygon(ctx,[[-w,y],[0,y+7],[w,y],[w+1,y+h],[0,y+h+8],[-w-1,y+h]],brass);
    polygon(ctx,[[-w+1,y+1],[0,y+8],[w-1,y+1],[0,y+11]],'#f3cf89',null);
    // The two separated rivets share a fill. Start each circle with
    // its own subpath so Canvas cannot connect them with a stray edge.
    ctx.beginPath();
    for(const x of [-w+7,w-7]){
      ctx.moveTo(x+2.5,y+7);ctx.arc(x,y+7,2.5,0,Math.PI*2);
    }
    ctx.fillStyle='#54361b';ctx.fill();
  }
  // The narrow rear cuff covers the shaft before the palm closes over it.
  // Draw its full lip so the pommel clip cannot cut a notch in the brass.
  function rearCuff(ctx,arm,rig,brass){
    ctx.save();ctx.translate(0,-100);ctx.rotate(arm.angle-rig.angle);
    trim(ctx,34,38-rearInset,12,brass);
    ctx.restore();
  }
  function arm(ctx,hand,left,{elbow,length,angle}){
    drawUpperArm(ctx,elbow,left);
    const padding=forearmMesh(hand,elbow,false,left?2:3);
    const cloth=ringShade(ctx,padding.rings[2],
      left?['#21151a','#603022','#ae5b36','#6c3325','#311b18']:
        ['#311b18','#6c3325','#ae5b36','#603022','#21151a']);
    fillLimb(ctx,padding,cloth);
    // Reuse the projected padding path as a clip before changing coordinates.
    // A crease must never extend into the exposed wrist or beyond the sleeve.
    ctx.save();ctx.clip();ctx.translate(hand.x,hand.y);ctx.rotate(angle);
    clothFolds(ctx,padding,hand,left);
    ctx.restore();
    ctx.save();ctx.translate(hand.x,hand.y);ctx.rotate(angle);
    const inset=left?0:rearInset;
    const shade=colors=>gradient(ctx,inset-58,0,58-inset,0,left?colors:colors.slice().reverse());
    const hide=shade(['#21151a','#603022','#ae5b36','#6c3325','#311b18']);
    const brass=shade(['#4a2b1a','#ae7335','#ffe09a','#c38a41','#58371c']);
    const iron=shade(['#101724','#364657','#91a2ab','#455566','#192330']);
    const end=length*.64;
    // Padded cloth is projected in camera space above. The original
    // wrist cuff and bracer remain attached to the rigid projected grip.
    // Continuous glove heel underneath the palm and the flared wrist band.
    // The rear leather follows the narrower cuff behind the heel.
    const liner=left?29:23,hem=left?36:30;
    polygon(ctx,[[-19,5],[19,5],[liner,33],[hem,66],[-hem,66],[-liner,33]],hide);
    polygon(ctx,bracerPlate(length,inset),iron,'#10131b',3);
    polygon(ctx,[[-25,42],[-7,45],[-14,end+2],[-40,end-5]],'#111a2c88',null);
    polygon(ctx,[[25,42],[9,45],[15,end+3],[39,end-6]],'#0a10195c',null);
    // Tapered bevels follow the actual bracer plate, not the screen.
    // Use a broad shoulder highlight and recessed opposite edge so the
    // plate reads as a curved metal shell at small viewport sizes.
    const light=left?-1:1;
    const near=35-inset+21*16/(end-32)-1,far=56-inset-21*12/(end-32)-1;
    polygon(ctx,[[light*(near-5),48],[light*near,48],[light*far,end-12],
      [light*(far-7),end-12]],'#d9e2df55',null);
    polygon(ctx,[[-light*(near-5),48],[-light*near,48],[-light*far,end-12],
      [-light*(far-7),end-12]],'#10151d88',null);
    // A single batched path of shallow wear marks per tone: fixed in
    // bracer space, clear of the wrist band, rune and flared edge.
    for(const [color,offset] of [['#10192355',0],['#d4ded933',1]]){
      ctx.strokeStyle=color;ctx.lineWidth=1;ctx.beginPath();
      for(let i=0;i<4;i++){
        const t=(i+1)/5,y=54+(end-72)*t+offset;
        const x=light*(23+12*t);
        ctx.moveTo(x,y);ctx.lineTo(x+light*(5+i%2),y-2);
      }
      ctx.stroke();
    }
    if(left)trim(ctx,34,38,12,brass);
    trim(ctx,end-9,57-inset,10,brass);
    const mid=(end+44)*.5;
    polygon(ctx,[[0,52],[16,mid],[0,end-5],[-16,mid]],brass,'#422913');
    polygon(ctx,[[0,61],[9,mid],[0,end-15],[-9,mid]],'#213442','#ffd98b',1);
    polygon(ctx,[[0,mid-7],[4,mid],[0,mid+7],[-4,mid]],'#8ee4da',null);
    ctx.restore();
    return brass;
  }
  // Finger pads stay locked around the shaft while the palm heel follows
  // its own forearm, including when the guard changes the projected angle.
  // The four pads have fixed shaft-local dimensions, independent of wrist angle.
  // Fan the knuckles around the grip. The little finger tucks inward
  // while the index climbs the shaft under the opposing thumb.
  const fingers=Object.freeze([
    [[-24,-22],[-16,-29],[6,-33],[19,-31],[24,-25],[22,-18],[11,-15],[-17,-11]],
    [[-25,-10],[-15,-15],[10,-18],[24,-15],[28,-8],[25,-2],[12,0],[-18,3]],
    [[-23,4],[-13,0],[11,-2],[23,1],[25,8],[20,14],[8,15],[-16,16]],
    [[-18,17],[-9,13],[7,13],[17,16],[18,21],[14,27],[3,30],[-13,28]]
  ].map(pad=>Object.freeze(pad.map(Object.freeze))));
  function gripAnatomy(rig,index,projection){
    const hand=rig.grips[index],left=index===0;
    const {elbow,length}=projection||forearm(hand,left);
    const ux=(elbow.x-hand.x)/length,uy=(elbow.y-hand.y)/length;
    const c=Math.cos(rig.angle),s=Math.sin(rig.angle),mirror=left?1:-1;
    const x=(ux*c+uy*s)*mirror,y=-ux*s+uy*c;
    const wrist=[x*36,y*36],nx=-y,ny=x;
    const half=left?18:22;
    const heel=[[nx*19,ny*19],[wrist[0]+nx*half,wrist[1]+ny*half],
      [wrist[0]-nx*half,wrist[1]-ny*half],[-nx*19,-ny*19]];
    return {wrist,heel,fingers};
  }
  function fist(ctx,rig,index,projection){
    const left=index===0,y=left?-215:-100;
    const {heel,fingers}=gripAnatomy(rig,index,projection);
    ctx.save();ctx.translate(0,y);ctx.scale(left?1:-1,1);
    // Light the moving heel across its wrist edge, not along the rigid shaft.
    // The pads retain their shaft-local shading and cached contact geometry.
    const palm=gradient(ctx,...heel[1],...heel[2],['#cc915d','#935636','#4b2a22']);
    // Round the exposed rear heel into the cuff without turning the pads.
    roundedSkin(ctx,heel,palm,'#422820',1.5,left ? .12 : .38);
    paintPads(ctx,fingers);
    ctx.restore();
  }
  const paintPads=retainedLayer(44,40,80,80,drawPads);
  function drawPads(ctx,fingers){
    const palm=gradient(ctx,-36,-30,28,32,['#cc915d','#935636','#4b2a22']);
    // Carry the continuous palm under the outer pad junctions, not just
    // the shaft. Keep the articulated fingertips and grip anchors unchanged.
    roundedSkin(ctx,[[-34,-14],[-26,-29],[2,-32],[25,-23],[26,13],
      [17,28],[-15,32],[-34,19],[-38,2]],palm);
    fingers.forEach((pad)=>{
      const [x,y]=pad[2],bend=pad[4][0]-x;
      const skin=gradient(ctx,x,y,x-2,pad[6][1]+2,['#e3a66d','#b46a46','#793927','#422319']);
      roundedSkin(ctx,pad,skin,'#39201b',1.35,.30);
      // Broad light on the middle phalanx, turning into shadow at the curl.
      polygon(ctx,[pad[1],[x,y+1],[x+3,y+4],[x-4,y+6],[-14,pad[1][1]+5]],'#ffcf8c63',null);
      polygon(ctx,[[x,y+2],[x+bend-2,pad[4][1]],pad[5],pad[6],
        [x-1,y+10],[x+2,y+6]],'#4b1c1b66',null);
      polygon(ctx,[[x-3,y+5],[x,y+8],[x-2,y+12]],'#5d302591',null);
    });
    // The thumb crosses the index and seats against the middle finger.
    polygon(ctx,[[-29,-16],[-13,-23],[15,-12],[13,-1],[3,4],
      [-15,-3],[-23,16]],'#32161582',null);
    const thumb=gradient(ctx,-12,-28,-21,13,['#f1bd81','#c68154','#9f5834','#80432e']);
    roundedSkin(ctx,[[-33,16],[-40,3],[-37,-15],[-26,-29],[-10,-28],
      [2,-20],[14,-12],[12,-4],[4,0],[-7,-5],[-17,-10],
      [-21,10]],thumb,'#48221a',1.6,.27);
    polygon(ctx,[[-34,-13],[-25,-25],[-13,-26],[-6,-21],[-20,-20]],'#ffd79c73',null);
    polygon(ctx,[[-10,-19],[-8,-12],[-13,-9],[-11,-14]],'#643322b0',null);
    polygon(ctx,[[2,-16],[11,-11],[10,-6],[5,-4],[-2,-9],[-2,-13]],'#d59c76','#784032',.9);
    polygon(ctx,[[3,-15],[10,-11],[10,-9],[5,-11]],'#ffe6bc99',null);
  }
  // Contact occlusion follows the tapered shaft, behind each fist. The
  // exposed edges fall away from the hand instead of floating above it.
  function gripContactShadows(ctx){
    const halfWidth=y=>12-2*(10-y)/409;
    for(const grip of [-215,-100])for(const side of [-1,1]){
      const inner=grip+side*24,outer=grip+side*42;
      const shadow=ctx.createLinearGradient(0,inner,0,outer);
      shadow.addColorStop(0,'#17100cb0');shadow.addColorStop(1,'#17100c00');
      polygon(ctx,[[-halfWidth(inner),inner],[halfWidth(inner),inner],
        [halfWidth(outer),outer],[-halfWidth(outer),outer]],shadow,null);
    }
  }
  function draw(canvas,rig){
    const ctx=canvas.getContext('2d');
    if(!ctx||ctx.isContextLost?.())return false;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();ctx.scale(canvas.width/1280,canvas.width/1280);
    ctx.lineJoin='round';
    const left=forearm(rig.grips[0],true),right=forearm(rig.grips[1],false);
    arm(ctx,rig.grips[0],true,left);
    const rightBrass=arm(ctx,rig.grips[1],false,right);
    ctx.save();ctx.translate(rig.x,rig.y);ctx.rotate(rig.angle);
    paintOccludedWeapon(ctx,rig,right);
    rearCuff(ctx,right,rig,rightBrass);
    fist(ctx,rig,0,left);fist(ctx,rig,1,right);
    ctx.restore();ctx.restore();
    return !ctx.isContextLost?.();
  }
  // Cache the detailed head tightly. A full weapon bitmap would resample
  // large transparent regions on either side of the narrow shaft.
  const paintHead=retainedLayer(128,464,264,120,drawHead);
  // Only shaft-local artwork is invariant. Rebuild the heel and arm every pose.
  // Use three samples per two units to smooth rotation without a full 2x layer.
  function retainedLayer(x,y,width,height,paint){
    let layer,ink,owner;
    return (ctx,data)=>{
      const doc=ctx.canvas?.ownerDocument;
      if(!doc?.createElement||!ctx.drawImage)return paint(ctx,data);
      // A lost backing surface or a different document cannot reuse old pixels.
      if(layer&&(owner!==doc||ink.isContextLost?.()))layer=null;
      if(!layer){
        const surface=doc.createElement('canvas');
        surface.width=1.5*width;surface.height=1.5*height;
        const nextInk=surface.getContext('2d');
        if(!nextInk||nextInk.isContextLost?.())return paint(ctx,data);
        ink=nextInk;owner=doc;
        ink.scale(1.5,1.5);ink.translate(x,y);ink.lineJoin='round';
        paint(ink,data);
        // A backing context can be lost during rasterization as well as between draws.
        if(ink.isContextLost?.())return paint(ctx,data);
        surface.addEventListener('contextlost',()=>{if(layer===surface)layer=null;},{once:true});
        layer=surface;
      }
      ctx.drawImage(layer,-x,-y,width,height);
    };
  }
  const paintShaft=retainedLayer(24,408,48,424,drawShaft);
  function paintWeapon(ctx){
    paintShaft(ctx);
    paintHead(ctx);
  }
  function drawShaft(ctx){
    const wood=ctx.createLinearGradient(-12,0,12,0);wood.addColorStop(0,'#241b18');wood.addColorStop(.4,'#9c6c3a');wood.addColorStop(.7,'#654226');wood.addColorStop(1,'#281c16');
    polygon(ctx,[[-12,10],[12,10],[10,-399],[-10,-399]],wood);
    ctx.strokeStyle='#39261b';ctx.lineWidth=2;
    for(let i=0;i<20;i++){ctx.beginPath();ctx.moveTo(-11,-22-i*14);ctx.lineTo(11,-30-i*14);ctx.stroke();}
    gripContactShadows(ctx);
    for(const y of [-315,-286,-11])polygon(ctx,[[-16,y-6],[16,y-6],[16,y+6],[-16,y+6]],'#ad8c4b');
  }
  function drawHead(ctx){
    const steel=ctx.createLinearGradient(0,-445,0,-345);steel.addColorStop(0,'#c0c5bf');steel.addColorStop(.24,'#67747c');steel.addColorStop(.6,'#394650');steel.addColorStop(1,'#78858b');
    polygon(ctx,[[-101,-437],[89,-437],[107,-418],[107,-356],[-101,-356],[-113,-374],[-113,-420]],steel,'#10191f',3);
    polygon(ctx,[[-101,-437],[-81,-455],[109,-455],[89,-437]],'#aeb9b9');
    polygon(ctx,[[89,-437],[109,-455],[127,-432],[127,-375],[107,-356],[107,-418]],'#26343d');
    ctx.save();
    polygon(ctx,[[-99,-433],[86,-433],[103,-415],[103,-360],[-99,-360],[-109,-376],[-109,-418]],'rgba(0,0,0,0)',null);
    ctx.clip();
    // Low-frequency hammer marks remain visible after the hand canvas is
    // downsampled. Fine scratches alone disappear at small viewport sizes.
    // Keep the marks inside the existing face clip, fixed to the weapon.
    for(let i=0;i<24;i++){
      const x=-109+(i*67%209),y=-436+(i*43%79);
      const w=8+(i*17%21),h=3+(i*11%8);
      polygon(ctx,[[x,y],[x+w*.58,y-h],[x+w,y-h*.35],
        [x+w*.74,y+h*.35],[x+w*.14,y+h]],i%3?'#d9e5e315':'#101e2b30',null);
    }
    for(let i=0;i<80;i++){
      const x=-110+(i*67%211),y=-436+(i*43%79),length=2+(i*17%23);
      ctx.strokeStyle=i%3?'#d9e5e31c':'#0b172c38';ctx.lineWidth=i%7?.6:1.6;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+length,y-.8);ctx.stroke();
    }
    ctx.restore();
    polygon(ctx,[[-99,-432],[86,-432],[99,-418],[94,-417],[83,-426],[-96,-426]],'#c1c9c5',null);
    polygon(ctx,[[-99,-364],[100,-364],[104,-357],[-100,-357]],'#1e2b32',null);
    for(const x of [-100,64]){
      polygon(ctx,[[x,-437],[x+23,-437],[x+23,-356],[x,-356]],'#9b824e');
      ctx.strokeStyle='#ead391';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+4,-431);ctx.lineTo(x+4,-362);ctx.stroke();
    }
    // Inlaid forge rune, cut into the face rather than an emissive overlay.
    ctx.strokeStyle='#c1af79';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-40,-417);ctx.lineTo(4,-417);ctx.lineTo(-18,-398);ctx.lineTo(5,-377);ctx.moveTo(-18,-425);ctx.lineTo(-18,-370);ctx.stroke();
    ctx.strokeStyle='#a7b0b0';ctx.lineWidth=1;
    for(const [x,y] of [[-62,-407],[28,-393],[-49,-370]]){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+13,y-5);ctx.stroke();}
  }
  const api={timing,pose,point,aimPose,forearm,gripAnatomy,sleeveGeometry,upperArmMesh,forearmMesh,limbOutline,pommelOcclusion,draw};
  if(typeof module==='object')module.exports=api;else root.MacarMaul=api;
})(globalThis);
