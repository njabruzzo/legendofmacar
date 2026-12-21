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
  // Two numbers give a corner, four give a quadratic control and endpoint.
  function contour(ctx,fill,points,edge,width=1.5){
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for(let i=1;i<points.length;i++){
      const p=points[i];
      if(p.length===4)ctx.quadraticCurveTo(...p);
      else ctx.lineTo(...p);
    }
    ctx.closePath();
    ctx.fillStyle=fill;ctx.fill();
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke();}
  }
  function arm(ctx,hand,left){
    const {elbow,length,angle}=forearm(hand,left);
    const shoulder=elbow.x+(left?-120:120);
    const slope=(shoulder-elbow.x)/(1080-elbow.y),d=62/(1+slope*slope);
    const cloth=gradient(ctx,elbow.x-d,elbow.y+slope*d,elbow.x+d,elbow.y-slope*d,['#100f17','#493234','#20181e']);
    contour(ctx,cloth,[[elbow.x-54,elbow.y],[elbow.x,elbow.y-95,elbow.x+54,elbow.y],
      [shoulder+76,1080],[shoulder-76,1080]],'#130f15');
    ctx.save();ctx.translate(hand.x,hand.y);ctx.rotate(angle);
    const shade=(w,colors)=>gradient(ctx,-w,0,w,0,left?colors:colors.slice().reverse());
    const hide=shade(37,['#21151a','#583327','#945638','#593122','#26191c','#18131a']);
    const brass=shade(42,['#523724','#a26b36','#f8d18a','#aa743c','#4d301d','#926132']);
    const iron=shade(44,['#141821','#43505a','#7e8b90','#414d59','#25313d','#161b26','#353e48']);
    const end=length*.66;
    // Bunched wool folds compress on the inside of the elbow.
    contour(ctx,shade(55,['#19151c','#543036','#70423c','#38242a','#1b141b']),
      [[-37,end-20],[37,end-20],[59,length-18],[57,length+33,0,length+49],
       [-61,length+47,-55,length-16]],'#160f14',2);
    // Keep four folds through foreshortening so none pop in mid-stroke.
    for(let i=0;i<4;i++){
      const y=end+5+i*(length-end-15)/4;
      const w=41+(y-end)*.12;
      contour(ctx,'#180f18aa',[[-w,y],[-8,y+22,w,y-3],[w+2,y+8],[12,y+37,-w,y+7]]);
      contour(ctx,'#c588665e',[[-w,y+8],[-28,y+16,10,y+17],[-20,y+23,-w,y+8]]);
    }
    // The glove narrows behind the cuff, with room for the wrist to roll.
    contour(ctx,hide,[[-22,-8],[19,-11],[29,17,27,64],[-28,64],[-30,22,-22,-8]],'#241619');
    for(const y of [26,34,43]){
      contour(ctx,'#24131aba',[[-26,y-4],[0,y+10,26,y-1],[24,y+5],[0,y+15,-26,y]]);
    }
    // Tapered fluted vambrace. Bow the rims around the forearm.
    const mid=(end+46)/2;
    contour(ctx,iron,[[-29,45],[0,54,29,45],[45,mid,45,end],
      [0,end+29,-45,end],[-43,mid,-29,45]],'#10131a',2.5);
    for(const side of [-1,1]){
      const x=side*21;
      contour(ctx,'#0c15227a',[[x,54],[side*26,mid,side*34,end],[side*11,end+5],[x,mid,x,54]]);
      contour(ctx,'#d2dee36b',[[x,54],[side*31,mid,side*36,end],[side*33,end],[side*28,mid,x,54]]);
    }
    for(const [y,w,h] of [[44,30,8],[end-7,46,7]]){
      contour(ctx,brass,[[-w,y],[0,y+17,w,y],[w+1,y+h],[0,y+h+20,-w-1,y+h]],'#2d1a12');
      contour(ctx,'#ffedbbba',[[-w,y],[0,y+16,w,y],[0,y+21,-w,y]]);
      for(const x of [-w+6,w-6]){
        ctx.beginPath();ctx.arc(x,y+6,2.4,0,Math.PI*2);ctx.fillStyle='#43281b';ctx.fill();
        ctx.beginPath();ctx.arc(x-.5,y+5,1,0,Math.PI*2);ctx.fillStyle='#ffe3a4';ctx.fill();
      }
    }
    // Inlaid lozenge, with the stone seated in a recessed brass bezel.
    polygon(ctx,[[0,63],[12,mid],[0,end],[-12,mid]],brass,'#281f1c',1);
    polygon(ctx,[[0,70],[8,mid],[0,end-8],[-8,mid]],'#192734',null);
    polygon(ctx,[[0,mid-9],[5,mid],[0,mid+9],[-5,mid]],'#377775',null);
    polygon(ctx,[[0,mid-9],[0,mid+2],[-5,mid]],'#bbe9d2',null);
    ctx.restore();
  }
  function fist(ctx,y,left){
    ctx.save();ctx.translate(0,y);ctx.scale(left?1:-1,1);
    const ink='#201419';
    const leather=gradient(ctx,-32,-24,13,32,['#ce9259','#955333','#683722','#382020','#24181c']);
    // The grip is seen from behind. The thumb hooks around the far side
    // of the haft, above the index. Only its bent tip peeks over the rim.
    contour(ctx,'#120c0da8',[[-11,-38],[11,-38],[11,41],[-11,41]]);
    contour(ctx,leather,[[-29,-14],[-26,-29,-16,-33],[-12,-39,1,-40],[12,-40,17,-32],
      [24,-23],[8,-10],[-20,-5]],ink,2);
    contour(ctx,'#faca86',[[-17,-32],[-7,-42,8,-37],[-4,-37,-17,-32]]);
    contour(ctx,'#542b1f',[[-16,-33],[-11,-34,-6,-29],[-17,-28]]);
    contour(ctx,leather,[[-35,16],[-42,-6,-29,-20],[-16,-31,6,-31],
      [29,-27],[29,16],[17,35,-7,35],[-25,32,-35,16]],ink,2);
    // Each finger turns away around the haft. Vary the knuckle heights,
    // widths and flexion, keeping the little finger tucked into the palm.
    const rows=left?[[3,-31,29,17],[5,-15,35,18],[3,2,32,17],[-2,18,23,14]]:
                    [[1,-31,27,17],[3,-15,33,18],[1,2,29,17],[-5,18,21,14]];
    for(const [x,h,tip,size] of rows){
      const bottom=h+size, bend=tip-10;
      const fold=gradient(ctx,x,h,tip,bottom,['#bb7545','#8a4d30','#50281e','#24171b']);
      contour(ctx,fold,[[x-10,h+5],[x,h-3,x+9,h],[bend,h-1],[tip-1,h+1,tip,h+8],
        [tip,bottom+2,tip-9,bottom],[x,bottom],[x-10,h+5]],ink,1.4);
      contour(ctx,'#da995f',[[x+9,h+1],[bend,h],[tip-4,h+3],[bend,h+2],[x+9,h+5]]);
      contour(ctx,'#2b1818aa',[[bend,h+2],[bend+5,h+7,bend-2,bottom],[bend,h+8,bend,h+2]]);
      contour(ctx,'#eba85b77',[[bend+3,h+4],[bend+6,h+8,bend+2,bottom-4],[bend+3,h+7]]);
      // Rounded, overlapping scales protect the four knuckles.
      const scale=gradient(ctx,x-7,h,x+4,bottom,['#b7bcb2','#68737a','#36414c','#19202a']);
      contour(ctx,scale,[[x-15,h+7],[x-4,h-3,x+5,h+1],[x+11,h+3,x+9,bottom-5],
        [x+4,bottom+1,x-6,bottom-2],[x-15,h+7]],'#291b1b');
      contour(ctx,'#f2cb8c',[[x-12,h+6],[x,h-3,x+6,h+3],[x,h+1,x-12,h+6]]);
    }
    // One continuous gauntlet back joins the splayed knuckles to the sleeve.
    const plate=gradient(ctx,-32,-19,-6,27,['#c6c5ae','#788791','#455564','#222d3a','#151c29']);
    contour(ctx,plate,[[-36,8],[-38,-14,-19,-22],[-6,-26],[2,-11,-1,4],
      [-2,17,-12,28],[-30,25,-36,8]],'#20191b',2);
    contour(ctx,'#dcb26e',[[-36,3],[-34,-19,-6,-26],[-12,-21],[-30,-15,-36,3]]);
    contour(ctx,'#202c3aa1',[[-32,7],[-17,8,-4,-10],[-12,11,-32,7]]);
    contour(ctx,'#9eb1b584',[[-32,7],[-13,5,-5,-12],[-14,10,-32,7]]);
    for(const [x,h] of [[-28,-6],[-14,18]]){
      ctx.beginPath();ctx.arc(x,h,2.6,0,Math.PI*2);ctx.fillStyle=ink;ctx.fill();
      ctx.beginPath();ctx.arc(x,h-0.6,1.8,0,Math.PI*2);ctx.fillStyle='#e7bd76';ctx.fill();
    }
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
