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
  // Camera-space gauntlets share the two rigid shaft anchors. The palm and
  // cuff sit to the side; the four curled fingers cross the near face.
  function drawGrip(ctx,y,side){
    ctx.save();ctx.translate(0,y);ctx.scale(side,1);
    polygon(ctx,[[18,-29],[61,-38],[88,-22],[83,28],[52,36],[17,27]],'#483832','#201b1c',2);
    polygon(ctx,[[48,-32],[66,-35],[79,-22],[76,25],[59,31],[47,25]],'#647078','#292d32',2);
    polygon(ctx,[[20,-27],[39,-29],[50,-18],[49,17],[35,29],[15,24]],'#8b6b54','#302320',2);
    for(let i=0;i<4;i++){
      const f=-24+i*13;
      polygon(ctx,[[-17,f+2],[-9,f-2],[20,f-1],[28,f+4],[23,f+11],[-9,f+11]],'#9c8064','#382b25',1.5);
      polygon(ctx,[[-8,f+1],[17,f+1],[22,f+4],[18,f+6],[-8,f+6]],'#c1a78a',null);
    }
    polygon(ctx,[[26,-27],[12,-34],[-2,-25],[-6,-15],[2,-10],[16,-17],[30,-16]],'#b29574','#382b25',1.5);
    ctx.restore();
  }
  function draw(canvas,rig){
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if(!rig.opacity)return;
    ctx.save();ctx.globalAlpha=1;ctx.scale(canvas.width/1280,canvas.width/1280);
    ctx.lineJoin='round';
    ctx.translate(rig.x,rig.y+rig.drop);ctx.rotate(rig.angle);
    // Keep highlights fixed to each surface as the head turns. Reuse the
    // same brass and leather ramps for all the fine bands along the haft.
    const shade=(x,y,u,v,...colors)=>{
      const paint=ctx.createLinearGradient(x,y,u,v);
      colors.forEach((color,i)=>paint.addColorStop(i/(colors.length-1),color));
      return paint;
    };
    const wood=shade(-12,0,12,0,'#1b1419','#6c3730','#ad6550','#794135','#4d2626','#26171b','#49332c');
    const leather=shade(-12,0,12,0,'#44251f','#ae6850','#e5a975','#82492f','#502925','#2c1919');
    const brass=shade(-16,0,16,0,'#472517','#b26724','#ffe296','#c77b30','#72371f','#edaa51','#57321d');
    // A high ore seam can lift the lower end of the haft into view.
    // Continue straight past the taper until both corners clear the canvas.
    const end=Math.max(430,(976-rig.y-rig.drop)/Math.max(.5,Math.cos(rig.angle)));
    polygon(ctx,[[-14,end],[14,end],[14,430],[10,-399],[-10,-399],[-14,430]],wood);
    ctx.strokeStyle='#39261b';ctx.lineWidth=2;
    for(let y=-288;y<end;y+=14){
      const w=Math.min(14,10+(y+399)*4/829);
      ctx.beginPath();ctx.moveTo(-w,y);ctx.lineTo(w,y-8);ctx.stroke();
    }
    // Catch just the raised lip of each leather turn in a single pass.
    ctx.save();ctx.globalCompositeOperation='source-atop';
    ctx.strokeStyle=leather;ctx.lineWidth=1.5;ctx.beginPath();
    for(let y=-288;y<end;y+=14){
      const w=Math.min(14,10+(y+399)*4/829);
      ctx.moveTo(-w+1,y+2);ctx.lineTo(w-1,y-6);
    }
    ctx.stroke();ctx.restore();
    for(const y of [-315,-286,-11])polygon(ctx,[[-16,y-6],[16,y-6],[16,y+6],[-16,y+6]],brass);
    const steel=shade(-8,-440,9,-353,'#ccd7d6','#617988','#293e50','#516574','#799199','#4f6673','#263741','#14222e');
    const crown=shade(-90,-455,102,-437,'#506075','#e7f2ed','#75899a','#b2c3ca','#4c6375','#b6ced5');
    const cheek=shade(90,-452,122,-363,'#869fac','#334654','#152431','#334757','#182530','#517080');
    const bronze=shade(0,-437,0,-356,'#ffdf82','#b86423','#82421c','#db9539','#a65b22','#774224','#f0aa43','#58311b');
    polygon(ctx,[[-101,-437],[89,-437],[107,-418],[107,-356],[-101,-356],[-113,-374],[-113,-420]],steel,'#10191f',3);
    polygon(ctx,[[-101,-437],[-81,-455],[109,-455],[89,-437]],crown);
    polygon(ctx,[[89,-437],[109,-455],[127,-432],[127,-375],[107,-356],[107,-418]],cheek);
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
    polygon(ctx,[[-99,-432],[86,-432],[99,-418],[94,-417],[83,-426],[-96,-426]],crown,null);
    polygon(ctx,[[-99,-364],[100,-364],[104,-357],[-100,-357]],'#1e2b32',null);
    // Inset ornament must not build up opacity during a reduced-motion fade.
    for(const x of [-100,64]){
      polygon(ctx,[[x,-437],[x+23,-437],[x+23,-356],[x,-356]],bronze);
      ctx.save();ctx.globalCompositeOperation='source-atop';
      polygon(ctx,[[x+17,-435],[x+22,-436],[x+22,-357],[x+17,-362]],'#59311c',null);
      for(const y of [-423,-397,-371]){
        polygon(ctx,[[x+6,y],[x+11,y-7],[x+17,y],[x+11,y+7]],'#60391e',null);
        polygon(ctx,[[x+6,y],[x+11,y-7],[x+17,y],[x+11,y+1]],'#f6c464',null);
      }
      ctx.restore();
      ctx.strokeStyle='#ead391';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+4,-431);ctx.lineTo(x+4,-362);ctx.stroke();
    }
    // Inlaid forge rune, cut into the face rather than an emissive overlay.
    const inlay=shade(0,-425,0,-370,'#f4ffff','#47dfeb','#99ffff','#17a6b8','#83f4fa');
    ctx.beginPath();ctx.moveTo(-40,-417);ctx.lineTo(4,-417);ctx.lineTo(-18,-398);ctx.lineTo(5,-377);
    ctx.moveTo(-18,-425);ctx.lineTo(-18,-370);
    ctx.strokeStyle=inlay;ctx.lineWidth=4;ctx.stroke();
    ctx.save();ctx.globalCompositeOperation='source-atop';
    for(const [width,color] of [[11,'#152833'],[8,'#c59046'],[5,inlay]]){
      ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle='#a7b0b0';ctx.lineWidth=1;
    for(const [x,y] of [[-62,-407],[28,-393],[-49,-370]]){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+13,y-5);ctx.stroke();}
    // Draw over the haft, including at the contact frame. Mirror the hands
    // without moving their anchors or changing simulation timing.
    drawGrip(ctx,-215,-1);drawGrip(ctx,-100,1);
    ctx.restore();
    // Fade the assembled silhouette once, not each overlapping surface.
    // The maul owns this transparent canvas, so no scene pixels are affected.
    if(rig.opacity<1){
      ctx.save();ctx.globalCompositeOperation='destination-in';ctx.globalAlpha=rig.opacity;
      ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.restore();
    }
  }
  const api={timing,pose,point,draw};
  if(typeof module==='object')module.exports=api;else root.MacarMaul=api;
})(globalThis);
