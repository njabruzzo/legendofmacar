/* Camera-space maul rig. Both grips are attached to one rigid shaft; the
 * simulation and view share the contact time. No animation state is hidden
 * in the renderer, so pause, reduced motion and replay are deterministic. */
(function(root){
  'use strict';
  const timing=Object.freeze({duration:.57,contact:.20});
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  const idle=[980,760,-.32],raised=[1000,680,.34],contact=[670,761,-.05],follow=[570,751,-.48],guard=[1100,710,-1.15];
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*smooth(t));
  const point=(rig,x,y)=>({x:rig.x+x*Math.cos(rig.angle)-y*Math.sin(rig.angle),y:rig.y+x*Math.sin(rig.angle)+y*Math.cos(rig.angle)});
  function pose({remaining=0,blocking=false,casting=false,time=0,walk=0,sway=0,quiet=false}={}){
    let p=idle,phase='idle';
    if(blocking&&remaining<=0){p=mix(idle,guard,Number(blocking));phase='guard';}
    else if(remaining>0&&!casting){
      const elapsed=clamp((timing.duration-remaining)/timing.duration)*timing.duration;
      if(elapsed<.12){phase='windup';p=mix(idle,raised,elapsed/.12);}
      else if(elapsed<timing.contact){phase='release';p=mix(raised,contact,(elapsed-.12)/(timing.contact-.12));}
      else if(elapsed<.28){phase='contact';p=mix(contact,follow,(elapsed-timing.contact)/.08);}
      else {phase='recovery';p=mix(follow,idle,(elapsed-.28)/(timing.duration-.28));}
      // Keep the contact pose readable without a large screen-space sweep.
      if(quiet)p=mix(idle,contact,.12*Math.sin(Math.PI*elapsed/timing.duration));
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
  function tone(hex,factor){
    return '#'+hex.slice(1).match(/../g).map(n=>Math.min(255,Math.round(parseInt(n,16)*factor)).toString(16).padStart(2,'0')).join('');
  }
  function segment(ctx,a,b,width,fill){
    const d=Math.hypot(b.x-a.x,b.y-a.y)||1,nx=-(b.y-a.y)/d,ny=(b.x-a.x)/d;
    const grad=ctx.createLinearGradient(a.x-nx*width,a.y-ny*width,a.x+nx*width,a.y+ny*width);
    for(const [t,f] of [[0,.43],[.13,.7],[.32,1.32],[.58,1.06],[.84,.72],[1,.4]])grad.addColorStop(t,tone(fill,f));
    ctx.save();
    polygon(ctx,[[a.x+nx*width,a.y+ny*width],[b.x+nx*width*.65,b.y+ny*width*.65],
      [b.x-nx*width*.65,b.y-ny*width*.65],[a.x-nx*width,a.y-ny*width]],grad);
    ctx.clip();
    for(let i=0;i<36;i++){
      const t=((i*37)%101)/101,side=((i*53)%97)/97*2-1;
      const x=a.x+(b.x-a.x)*t+nx*side*width,y=a.y+(b.y-a.y)*t+ny*side*width;
      ctx.strokeStyle=i%3?'#e4d7b315':'#05080d40';ctx.lineWidth=i%4?.7:1.5;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(b.x-a.x)*.035,y+(b.y-a.y)*.035);ctx.stroke();
    }
    ctx.restore();
  }
  function arm(ctx,hand,left){
    const shoulder={x:left?450:1290,y:900},elbow={x:left?hand.x-150:hand.x+180,y:hand.y+135};
    segment(ctx,shoulder,elbow,62,'#382c28');
    segment(ctx,elbow,hand,46,'#59483b');
    const cuff={x:hand.x+(left?-48:57),y:hand.y+40};
    segment(ctx,elbow,cuff,44,'#363f48');
    segment(ctx,{x:elbow.x-7,y:elbow.y-8},{x:cuff.x-7,y:cuff.y-8},12,'#7d8588');
    segment(ctx,cuff,hand,32,'#ad774f');
    ctx.fillStyle='#c5a260';for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(cuff.x+(left?-1:1)*i*19,cuff.y+i*16,3,0,Math.PI*2);ctx.fill();}
  }
  function fist(ctx,y,left){
    ctx.save();ctx.translate(0,y);
    const skin=ctx.createLinearGradient(-30,-24,30,26);skin.addColorStop(0,'#d1a578');skin.addColorStop(.35,'#a47750');skin.addColorStop(1,'#493229');
    polygon(ctx,[[-29,-19],[-14,-30],[21,-25],[31,-8],[26,24],[-22,25],[-32,10]],skin);
    const leather=ctx.createLinearGradient(-25,0,28,0);leather.addColorStop(0,'#4b3429');leather.addColorStop(.5,'#a27850');leather.addColorStop(1,'#39281f');
    // Four curved fingers cross the shaft; the thumb hooks back over them.
    for(let i=0;i<4;i++){
      const h=-22+i*12;
      polygon(ctx,[[-26,h],[-13,h-3],[20,h-2],[25,h+3],[20,h+9],[-22,h+8]],leather,'#402a22',1.6);
      ctx.strokeStyle='#d1a275';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(-16,h);ctx.lineTo(15,h);ctx.stroke();
    }
    const side=left?-1:1;
    polygon(ctx,[[side*29,-17],[side*13,-26],[side*5,-15],[side*13,7],[side*28,11]],skin);
    ctx.strokeStyle='#e2ba86';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(side*23,-15);ctx.lineTo(side*15,-19);ctx.lineTo(side*10,-14);ctx.stroke();
    ctx.restore();
  }
  function draw(canvas,rig){
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();ctx.scale(canvas.width/1280,canvas.height/720);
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
    for(let i=0;i<160;i++){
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
  const api={timing,pose,point,draw};
  if(typeof module==='object')module.exports=api;else root.MacarMaul=api;
})(globalThis);
