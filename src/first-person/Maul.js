/* Camera-space maul rig. The shaft anchors remain rigid and the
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
  const digProgress=digging=>1-(digging%timing.dig)/timing.dig;
  const digLift=digging=>{
    const t=digProgress(digging);
    return smooth(Math.min(t/.2,(1-t)/.2));
  };
  function scoop(idle,digging,quiet){
    const t=digProgress(digging);
    const depth=t<.36?smooth(t/.36):smooth((1-t)/.64);
    return mix(idle,[832,695,-.94],quiet?depth*.08:depth);
  }
  function pose({rite=false,remaining=0,digging=0,interruptedDig=0,blocking=false,casting=false,time=0,walk=0,sway=0,quiet=false}={}){
    const idle=rite?mix(rest,altarRest,rite):rest;
    let p=idle,phase='idle',lift=0;
    if(remaining>0&&!casting){
      const elapsed=clamp((timing.duration-remaining)/timing.duration)*timing.duration;
      // Lift the weapon from below the frame and let it fall away after
      // follow-through. Keep the simulation's contact anchors unchanged.
      lift=smooth(Math.min(elapsed/.12,remaining/(timing.duration-.28)));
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
      lift=digLift(digging);
      phase='dig';
    }
    if(interruptedDig>0&&remaining>0){
      // Meet the regular windup before release without delaying contact.
      const elapsed=(casting?timing.cast:timing.duration)-remaining;
      if(elapsed<.12){
        const blend=smooth(elapsed/.12);
        p=mix(scoop(idle,interruptedDig,quiet),p,elapsed/.12);
        const startLift=digLift(interruptedDig);
        lift=startLift+(lift-startLift)*blend;
      }
    }
    // Blend from the current stroke throughout the 120 ms guard transition.
    if(blocking){
      p=mix(p,guard,Number(blocking));
      if(remaining<=0)phase='guard';
    }
    const rig={x:p[0]+(quiet?0:sway*7),y:p[1]+(quiet?0:walk*5+Math.sin(time*1.5)*2),angle:p[2],phase};
    // Reduced motion fades in place instead of sweeping up the viewport.
    rig.drop=quiet?0:780*(1-lift);
    rig.opacity=quiet?lift:Number(lift>0);
    rig.grips=[point(rig,0,-215),point(rig,0,-100)];
    rig.head=point(rig,0,-390);rig.pommel=point(rig,0,0);
    return rig;
  }
  function polygon(ctx,vertices,fill,stroke='#171416',width=2){
    ctx.beginPath();vertices.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
    ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  function draw(canvas,rig){
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if(!rig.opacity)return;
    ctx.save();ctx.globalAlpha=rig.opacity;ctx.scale(canvas.width/1280,canvas.width/1280);
    ctx.lineJoin='round';
    ctx.translate(rig.x,rig.y+rig.drop);ctx.rotate(rig.angle);
    const wood=ctx.createLinearGradient(-12,0,12,0);wood.addColorStop(0,'#241b18');wood.addColorStop(.4,'#9c6c3a');wood.addColorStop(.7,'#654226');wood.addColorStop(1,'#281c16');
    // A high ore seam can lift the lower end of the haft into view.
    // Continue straight past the taper until both corners clear the canvas.
    const end=Math.max(430,(976-rig.y-rig.drop)/Math.max(.5,Math.cos(rig.angle)));
    polygon(ctx,[[-14,end],[14,end],[14,430],[10,-399],[-10,-399],[-14,430]],wood);
    ctx.strokeStyle='#39261b';ctx.lineWidth=2;
    for(let y=-288;y<end;y+=14){
      const w=Math.min(14,10+(y+399)*4/829);
      ctx.beginPath();ctx.moveTo(-w,y);ctx.lineTo(w,y-8);ctx.stroke();
    }
    // Dark leather wraps mark the two actual grip anchors. Keep every
    // seam inside the tapered shaft, including at portrait scale.
    const haftWidth=y=>10+(y+399)*4/829;
    const leather=ctx.createLinearGradient(-12,0,12,0);
    leather.addColorStop(0,'#211a17');leather.addColorStop(.45,'#594332');leather.addColorStop(1,'#271f1b');
    for(const centre of [-215,-100]){
      const top=centre-37,bottom=centre+37;
      polygon(ctx,[[-haftWidth(top),top],[haftWidth(top),top],
        [haftWidth(bottom),bottom],[-haftWidth(bottom),bottom]],leather,'#211a17',1);
      ctx.strokeStyle='#a18561';ctx.lineWidth=1;
      for(let y=top+7;y<=bottom-7;y+=10){
        ctx.beginPath();ctx.moveTo(-haftWidth(y)+2,y);
        ctx.lineTo(haftWidth(y-4)-2,y-4);ctx.stroke();
      }
    }
    for(const y of [-315,-286,-11])polygon(ctx,[[-16,y-6],[16,y-6],[16,y+6],[-16,y+6]],'#ad8c4b');
    const steel=ctx.createLinearGradient(0,-445,0,-345);steel.addColorStop(0,'#c0c5bf');steel.addColorStop(.24,'#67747c');steel.addColorStop(.6,'#394650');steel.addColorStop(1,'#78858b');
    polygon(ctx,[[-101,-437],[89,-437],[107,-418],[107,-356],[-101,-356],[-113,-374],[-113,-420]],steel,'#10191f',3);
    polygon(ctx,[[-101,-437],[-81,-455],[109,-455],[89,-437]],'#aeb9b9');
    polygon(ctx,[[89,-437],[109,-455],[127,-432],[127,-375],[107,-356],[107,-418]],'#26343d');
    ctx.save();
    polygon(ctx,[[-99,-433],[86,-433],[103,-415],[103,-360],[-99,-360],[-109,-376],[-109,-418]],'rgba(0,0,0,0)',null);
    ctx.clip();
    // Low-frequency hammer marks remain visible after the weapon canvas is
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
    ctx.restore();
  }
  const api={timing,pose,point,draw};
  if(typeof module==='object')module.exports=api;else root.MacarMaul=api;
})(globalThis);
