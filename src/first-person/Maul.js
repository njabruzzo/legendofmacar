/* Camera-space maul rig. Both grips are attached to one rigid shaft; the
 * simulation and view share the contact time. No animation state is hidden
 * in the renderer, so pause, reduced motion and replay are deterministic. */
(function(root){
  'use strict';
  const timing=Object.freeze({duration:.57,cast:.74,contact:.20,dig:.42});
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  const rest=[980,716,-.32],altarRest=[1015,716,.25],raised=[1000,680,.34],contact=[670,688,-.05],follow=[570,677,-.48],guard=[1100,655,-1.15];
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*smooth(t));
  const point=(rig,x,y)=>({x:rig.x+x*Math.cos(rig.angle)-y*Math.sin(rig.angle),y:rig.y+x*Math.sin(rig.angle)+y*Math.cos(rig.angle)});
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
    rig.grips=[point(rig,0,-215),point(rig,0,-100)];
    rig.head=point(rig,0,-390);rig.pommel=point(rig,0,0);
    return rig;
  }
  function polygon(ctx,vertices,fill,stroke='#171416',width=2){
    ctx.beginPath();vertices.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
    ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  // The elbows trail their respective grips toward opposite sides of the
  // camera. Reach changes the apparent length of the bracer as the arms turn.
  function forearm(hand,left){
    const side=left?-1:1;
    const dx=side*150+((left?270:1120)-hand.x)*.24;
    const dy=172+(610-hand.y)*.32;
    const elbow={x:hand.x+dx,y:hand.y+dy};
    return {elbow,length:Math.hypot(dx,dy),angle:Math.atan2(-dx,dy)};
  }
  function gradient(ctx,x0,y0,x1,y1,colors){
    const g=ctx.createLinearGradient(x0,y0,x1,y1);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function arm(ctx,hand,left){
    const {elbow,length,angle}=forearm(hand,left);
    // Keep the upper sleeve pointed down toward the shoulder as the
    // forearm turns. A rounded elbow covers the joint from either side.
    const shoulder=elbow.x+(left?-92:92);
    const sleeve=gradient(ctx,elbow.x-62,0,elbow.x+62,0,['#251719','#75402d','#351f1b']);
    polygon(ctx,[[elbow.x-59,elbow.y],[elbow.x+59,elbow.y],[shoulder+85,1080],[shoulder-85,1080]],sleeve);
    ctx.beginPath();ctx.arc(elbow.x,elbow.y,60,0,Math.PI*2);ctx.fillStyle=sleeve;ctx.fill();
    ctx.save();ctx.translate(hand.x,hand.y);ctx.rotate(angle);
    const shade=colors=>gradient(ctx,-48,0,48,0,left?colors:colors.slice().reverse());
    const hide=shade(['#21151a','#603022','#ae5b36','#6c3325','#311b18']);
    const brass=shade(['#4a2b1a','#ae7335','#ffe09a','#c38a41','#58371c']);
    const iron=shade(['#101724','#364657','#91a2ab','#455566','#192330']);
    const end=length*.68;
    // The padded sleeve continues below the camera even on tall phones.
    polygon(ctx,[[-42,end-14],[42,end-14],[60,length],[44,length+30],[0,length+47],[-44,length+30],[-60,length]],hide);
    for(let y=end+8;y<length-14;y+=26){
      const w=48+(y-end)*.15;
      polygon(ctx,[[-w,y],[1,y+12],[w,y],[w,y+17],[1,y+31],[-w,y+17]],hide,'#321c19');
    }
    // Continuous glove heel underneath the palm and the flared wrist band.
    polygon(ctx,[[-18,-9],[18,-9],[30,37],[33,66],[-33,66],[-30,37]],hide);
    polygon(ctx,[[-31,32],[31,32],[49,end],[0,end+17],[-49,end]],iron,'#10131b',3);
    polygon(ctx,[[-25,42],[-7,45],[-14,end+2],[-40,end-5]],'#111a2c88',null);
    polygon(ctx,[[25,42],[9,45],[15,end+3],[39,end-6]],'#0a10195c',null);
    for(const [y,w,h] of [[34,35,12],[end-9,50,10]]){
      polygon(ctx,[[-w,y],[0,y+7],[w,y],[w+1,y+h],[0,y+h+8],[-w-1,y+h]],brass);
      polygon(ctx,[[-w+1,y+1],[0,y+8],[w-1,y+1],[0,y+11]],'#f3cf89',null);
      for(const x of [-w+7,w-7]){
        ctx.beginPath();ctx.arc(x,y+7,2.5,0,Math.PI*2);ctx.fillStyle='#54361b';ctx.fill();
      }
    }
    const mid=(end+44)*.5;
    polygon(ctx,[[0,52],[16,mid],[0,end-5],[-16,mid]],brass,'#422913');
    polygon(ctx,[[0,61],[9,mid],[0,end-15],[-9,mid]],'#213442','#ffd98b',1);
    polygon(ctx,[[0,mid-7],[4,mid],[0,mid+7],[-4,mid]],'#8ee4da',null);
    ctx.restore();
  }
  function fist(ctx,y,left){
    ctx.save();ctx.translate(0,y);ctx.scale(left?1:-1,1);
    const palm=gradient(ctx,-32,-23,24,25,['#d59658','#894931','#3b211d']);
    polygon(ctx,[[-34,-12],[-26,-26],[4,-29],[24,-19],[27,14],[16,27],[-16,29],[-33,16]],palm);
    // Stagger the knuckles and curl the fingertips around the far edge.
    for(let i=0;i<4;i++){
      const h=-26+i*13,x=[24,30,28,21][i];
      const leather=gradient(ctx,0,h,0,h+14,['#f1bc7c','#ad6741','#733c27','#3d231e']);
      polygon(ctx,[[-22,h+3],[-9,h],[x-7,h+1],[x,h+5],[x-1,h+11],[x-8,h+14],[-19,h+13]],leather,'#331d1a',1.6);
      polygon(ctx,[[x-9,h+2],[x,h+5],[x-1,h+10],[x-10,h+12],[x-6,h+7]],'#41211c66',null);
      polygon(ctx,[[-8,h+1],[8,h+2],[2,h+4],[-10,h+3]],'#f0be83',null);
    }
    const thumb=gradient(ctx,-24,-26,-11,14,['#f6c586','#ae6944','#623224']);
    polygon(ctx,[[-32,15],[-36,-6],[-29,-22],[-15,-31],[-4,-28],[0,-20],[-4,-13],[-15,-7],[-18,6]],thumb,'#331b14');
    polygon(ctx,[[-28,-20],[-15,-28],[-6,-26],[-17,-24]],'#ffdc9f',null);
    polygon(ctx,[[-32,-4],[-21,-12],[-15,-9],[-23,-8]],'#603422',null);
    ctx.restore();
  }
  function draw(canvas,rig){
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();ctx.scale(canvas.width/1280,canvas.width/1280);
    ctx.lineJoin='round';
    arm(ctx,rig.grips[0],true);arm(ctx,rig.grips[1],false);
    ctx.save();ctx.translate(rig.x,rig.y);ctx.rotate(rig.angle);
    const wood=ctx.createLinearGradient(-12,0,12,0);wood.addColorStop(0,'#241b18');wood.addColorStop(.4,'#9c6c3a');wood.addColorStop(.7,'#654226');wood.addColorStop(1,'#281c16');
    polygon(ctx,[[-12,10],[12,10],[10,-399],[-10,-399]],wood);
    ctx.strokeStyle='#39261b';ctx.lineWidth=2;
    for(let i=0;i<20;i++){ctx.beginPath();ctx.moveTo(-11,-22-i*14);ctx.lineTo(11,-30-i*14);ctx.stroke();}
    for(const y of [-315,-286,-11])polygon(ctx,[[-16,y-6],[16,y-6],[16,y+6],[-16,y+6]],'#ad8c4b');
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
    fist(ctx,-215,true);fist(ctx,-100,false);
    ctx.restore();ctx.restore();
  }
  const api={timing,pose,point,forearm,draw};
  if(typeof module==='object')module.exports=api;else root.MacarMaul=api;
})(globalThis);
