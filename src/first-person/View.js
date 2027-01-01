/* Perspective camera, torch light, fog, opaque masonry and cutout miniatures. */
(function (root) {
  'use strict';
  const $=id=>document.getElementById(id);
  const atlas = new Map();
  const sheets = {
    kin:['macar pordoom fendur orbo talpor noz',[0,512,1024,1536],[0,501,1024]],
    hands:['torch maul',[0,720,1440],[0,720]],
    foes:['rat goblin spider thin guardian goblinKing spiderQueen orc matron',[0,411,834,1254],[0,384,804,1254]],
    depths:['ember stone eye dragon king hound ogre duergar giant',[0,412,831,1254],[0,401,788,1254]],
    objects:['rubble chest altar door lever lift anvil throne toy',[0,426,838,1254],[0,379,793,1254]],
    denizens:['wolf pixie beetle centipede kobold shaman seer salamander elf hulk wraith skeleton',[0,360,723,1086,1448],[0,353,708,1086]],
    relics:['hammer shield potion pack search camp map book tooth holyAnvil crown ruby ale bolts crystal coins',[0,200,400,600,800],[0,200,397,590,800]]
  };
  const faces=[[143,9,245],[655,19,250],[1142,0,271],[140,508,251],[638,506,239],[1153,522,265]];
  const sprites=new Map(),contacts=new WeakMap();
  // Fixed ring directions are shared by every procedural fighter at each detail level.
  const fighterDirections=Object.fromEntries([4,6,8].map(n=>[n,Array.from({length:n},(_,i)=>{
    const q=i*2*Math.PI/n;
    return [Math.cos(q),Math.sin(q)];
  })]));
  const scene=$('scene'),{dist,offset,clamp}=MacarWorld;
  const materials=['ashlar','flag','basalt','oak','lion','gold','cloth','iron'];
  const textures=new Map(),{batches,build,point}=MacarStone;
  let renderer,w,h,mesh,source,resolution=1,averaged=17,counted=0;
  // The maul canvas is a retained layer. An identical pose need not repaint
  // hundreds of paths, especially during reduced-motion exploration.
  let lastMaulPaint=null;
  function paintMaul(canvas,rig,aim){
    if(aim)aimMiningStroke(canvas,rig,aim);
    const previous=lastMaulPaint;
    if(previous&&previous.canvas===canvas&&previous.width===canvas.width&&previous.height===canvas.height&&
      previous.opacity===rig.opacity&&(
        (rig.opacity===0&&!aim&&!previous.aimed)||
        (previous.x===rig.x&&previous.y===rig.y&&previous.angle===rig.angle&&previous.drop===rig.drop)))return;
    root.MacarMaul.draw(canvas,rig);
    lastMaulPaint={canvas,width:canvas.width,height:canvas.height,x:rig.x,y:rig.y,angle:rig.angle,
      drop:rig.drop,opacity:rig.opacity,aimed:!!aim};
  }
  // The portrait weapon canvas is 125% of the viewport width and sits
  // bottom right. Aim for the mineral in screen space, moving the shaft
  // and its anchor points together.
  function aimMiningStroke(canvas,rig,{x,y,base}){
    // Subtract the same pose without a scoop. This follows the rig's
    // guard and interruption blends without a separate animation clock.
    const maul=root.MacarMaul;
    const contact=maul.pose({digging:maul.timing.dig*.64});
    const weight=clamp((rig.angle-base.angle)/(contact.angle-maul.pose({}).angle),0,1);
    const stroke=contact.head;
    let targetX=1280+(x-w)*1024/w,targetY=960+(y-h)*1024/w;
    if(w>h){
      // Landscape phones move the canvas with the action bar and safe area.
      const layer=canvas.getBoundingClientRect?.(),game=$('game').getBoundingClientRect?.();
      if(!layer?.width||!layer.height||!game)return;
      targetX=(game.left+x-layer.left)*1280/layer.width;
      targetY=(game.top+y-layer.top)*960/layer.height;
    }
    // As the head moves across the wall, pivot the handle down toward
    // the shoulder line instead of pulling the far wrist past its reach.
    const across=clamp(targetX-stroke.x,-90,360);
    const turn=clamp(across/360,0,1)*-contact.angle;
    // Blend the corrected contact pose at the pommel. Pivoting around
    // a moving head would pull the grips out of reach during windup.
    const u=contact.x-stroke.x,v=contact.y-stroke.y;
    const dx=across+Math.cos(turn)*u-Math.sin(turn)*v-u;
    const dy=clamp(targetY-stroke.y,-345,w>h?400:80)+Math.sin(turn)*u+Math.cos(turn)*v-v;
    const angle=turn*weight,cs=Math.cos(angle),sn=Math.sin(angle);
    for(const part of [rig.pommel,rig.head,...rig.grips]){
      const x=part.x-rig.x,y=part.y-rig.y;
      part.x=rig.x+dx*weight+cs*x-sn*y;
      part.y=rig.y+dy*weight+sn*x+cs*y;
    }
    rig.x+=dx*weight;rig.y+=dy*weight;rig.angle+=angle;
  }
  function prepareDragon(){
    // The sheet retains pale backing between the wing tips, spines and tail.
    // Clip just those openings in the original 412 × 387 anchor space.
    const [sheet,x,y,width,height]=atlas.get('dragon');
    const tile=document.createElement('canvas');
    tile.width=width;tile.height=height;
    const pen=tile.getContext('2d');
    pen.beginPath();
    function outline(x,y,...points){
      pen.moveTo(x,y);
      for(let i=0;i<points.length;i+=2)pen.lineTo(points[i],points[i+1]);
      pen.closePath();
    }
    outline(0,0,width,0,width,height,0,height);
    // Open spaces between the neck spines and the shoulders.
    outline(147,107,160,104,167,107,158,121);
    outline(153,138,169,128,166,155,151,147,160,146);
    outline(289,104,308,106,305,111,292,117);
    outline(282,119,296,125,298,138,303,136,288,153,281,138,284,132,279,126);
    outline(272,278,275,296,260,302,266,291);
    // Wing membranes and tail.
    outline(67,233,72,235,76,252,65,261,72,265,54,277,61,280,47,292,
      51,301,42,310,34,310,32,299,41,264,49,252,54,253);
    outline(319,232,327,234,332,261,325,267,322,250,315,254,314,244);
    outline(350,245,356,247,366,273,366,294,361,307,352,306,347,302,
      338,306,337,301,326,303,336,290,328,282,336,265);
    pen.clip('evenodd');
    pen.drawImage(sheet,x,y,width,height,0,0,width,height);
    atlas.set('dragon',[tile,0,0,width,height]);
  }
  function prepare(){
    // Context restoration reuses this module. Check for collisions only
    // among the sprite and material names registered in this pass.
    atlas.clear();
    for(const [key,[names,x,y]] of Object.entries(sheets)){
      const image=$('sheet-'+key),n=x.length-1;
      names.split(' ').forEach((name,i)=>{
        const col=i%n,row=Math.floor(i/n);
        atlas.set(name,[image,x[col],y[row],x[col+1]-x[col],y[row+1]-y[row]]);
      });
    }
    prepareDragon();
    const fabric=$('sheet-mantles');
    atlas.set('mantles',[fabric,0,0,fabric.naturalWidth||fabric.width,fabric.naturalHeight||fabric.height]);
    faces.forEach(([x,y,d],i)=>atlas.set('face'+i,[$('sheet-kin'),x,y,d,d]));
    const maul=$('maul');maul.width=1280;maul.height=960;lastMaulPaint=null;
    maul.oncontextrestored=()=>{lastMaulPaint=null;};
    // The neighbouring capes share a narrow diagonal gutter in this sheet.
    const champions=$('sheet-champions');
    const bounds={warlord:[0,0,436,392],guard:[436,0,418,387],sergeant:[856,0,398,392],
      chieftain:[0,394,412,413],undying:[348,388,507,411],warg:[855,394,399,409],
      amethyst:[0,810,442,444],wizard:[428,800,414,454],revenant:[832,805,422,449]};
    for(const [key,[x,y,width,height]] of Object.entries(bounds)){
      const c=document.createElement('canvas');c.width=width;c.height=height;
      const pen=c.getContext('2d');
      pen.translate(-x,-y);
      if(key==='chieftain'||key==='undying'){
        pen.beginPath();
        pen.moveTo(414,385);pen.lineTo(414,651);pen.lineTo(352,737);pen.lineTo(349,809);
        const edge=key==='chieftain'?0:855;
        pen.lineTo(edge,809);pen.lineTo(edge,385);pen.closePath();pen.clip();
      }
      if(key==='amethyst'||key==='wizard'){
        pen.beginPath();
        pen.moveTo(426,800);pen.lineTo(421,1015);pen.lineTo(439,1125);pen.lineTo(443,1254);
        const edge=key==='amethyst'?0:832;
        pen.lineTo(edge,1254);pen.lineTo(edge,800);pen.closePath();pen.clip();
      }
      pen.drawImage(champions,0,0);atlas.set(key,[c,0,0,width,height]);
    }
    for(const [i,name] of materials.entries()){
      if(atlas.has(name))throw Error('Material shares a sprite name: '+name);
      const im=$('sheet-'+(i<4?'stone':'forge')),s=(im.naturalWidth||im.width)/2;
      atlas.set(name,[im,(i%2)*s+4,(i%4>=2?s:0)+4,s-8,s-8]);
    }
    atlas.set('flame',[$('sheet-hands'),285,0,365,265]);
  }
  function prepareScene(software=false){
    prepare();
    renderer=(!software&&gpu())||MacarSoftware(scene,texture);
    resize();
  }
  function picture(key,cl=''){
    if(!sprites.has(key)){
      const cv=document.createElement('canvas'),box=atlas.get(key);
      if(!box)throw Error('No art for '+key);
      cv.width=box[3];cv.height=box[4];
      cv.getContext('2d').drawImage(...box,0,0,cv.width,cv.height);
      sprites.set(key,cv.toDataURL('image/webp',.92));
    }
    return '<img class="sprite '+cl+'" src="'+sprites.get(key)+'" alt="" draggable="false">';
  }
  function texture(key){
    if(textures.has(key))return textures.get(key);
    if(key.startsWith('soul-')){
      const ghost={...texture(key.slice(5)),kind:5};
      textures.set(key,ghost);return ghost;
    }
    const c=document.createElement('canvas'),v=atlas.get(key),material=materials.includes(key)||key==='pelt';
    c.width=c.height=material?512:v?Math.min(512,v[3]):96;
    if(v&&!material)c.height=Math.min(512,v[4]);
    if(key==='mantles')c.width=c.height=1024;
    if(key==='shaft'){c.width=192;c.height=256;}
    if(key==='sheen'){c.width=128;c.height=192;}
    const ctx=c.getContext('2d');
    if(v){
      ctx.imageSmoothingQuality='high';ctx.drawImage(...v,0,0,c.width,c.height);
    }else if(key==='battleCry'||key==='blessing'){
      // A pair of broken sound waves, or a diamond cut like the chief's ruby.
      // Bake the amber penumbra into each small additive texture once.
      ctx.translate(48,48);
      ctx.beginPath();
      if(key==='battleCry'){
        for(const side of [0,Math.PI])for(const r of [30,42]){
          const arc=r===42?.57:.82;
          ctx.moveTo(r*Math.cos(side-arc),r*Math.sin(side-arc));
          ctx.arc(0,0,r,side-arc,side+arc);
        }
      }else{
        ctx.arc(0,0,31,0,Math.PI*2);
        for(let i=0;i<4;i++){
          ctx.moveTo(0,-43);ctx.lineTo(43,0);
          ctx.moveTo(0,-32);ctx.lineTo(4,-22);ctx.lineTo(0,-14);ctx.lineTo(-4,-22);ctx.closePath();
          ctx.rotate(Math.PI/2);
        }
      }
      for(const [width,color] of [[10,'#ff70002b'],[5,'#ff9b2259'],[2,'#ffe197']]){
        ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
      }
    }else if(key==='riteCoal'){
      // Faceted brass collar, a dark recessed coal and a single chipped edge.
      // Bake once. The fire above each socket is a separate additive pass.
      ctx.translate(48,48);
      function face(radius,colors){
        const ramp=ctx.createLinearGradient(-18,-radius,18,radius);
        colors.forEach((color,i)=>ramp.addColorStop(i/(colors.length-1),color));
        ctx.beginPath();
        for(let i=0;i<8;i++){
          const angle=(i+.5)*Math.PI/4;
          ctx.lineTo(radius*Math.cos(angle),radius*Math.sin(angle));
        }
        ctx.closePath();ctx.fillStyle=ramp;ctx.fill();
      }
      face(48,['#4e301c','#130e12']);
      face(43,['#fff0b2','#d68736','#6f3718','#d49647']);
      face(36,['#381914','#97511e','#f8c35e']);
      face(30,['#080708','#211624','#514148']);
      ctx.strokeStyle='#120d10';ctx.lineWidth=4;
      ctx.beginPath();ctx.moveTo(-25,10);ctx.lineTo(-4,1);
      ctx.lineTo(4,-16);ctx.lineTo(18,-22);ctx.stroke();
    }else if(key==='focusRune'){
      // Echo the faceted stone in the centre of the brazier's iron plinth.
      // Cut its brass setting from the existing atlas once, at texture creation.
      const [sheet,x,y,w,h]=atlas.get('iron');
      ctx.beginPath();ctx.moveTo(48,0);ctx.lineTo(96,48);ctx.lineTo(48,96);ctx.lineTo(0,48);
      ctx.closePath();ctx.clip();
      ctx.fillStyle='#041922';ctx.fillRect(0,0,96,96);
      ctx.beginPath();ctx.moveTo(48,8);ctx.lineTo(88,48);ctx.lineTo(48,88);ctx.lineTo(8,48);
      ctx.closePath();ctx.clip();
      ctx.drawImage(sheet,x+.259*w,y+.259*h,.482*w,.482*h,8,8,80,80);
    }else if(key==='shutter'){
      // Etched bronze shutter fitted to the Tyrant's almond-shaped socket.
      // Draw once at double scale. No pixels from the portrait are replaced.
      c.width=304;c.height=188;
      ctx.scale(2,2);
      ctx.beginPath();ctx.moveTo(1,47);
      ctx.bezierCurveTo(35,-14,117,-14,151,47);
      ctx.bezierCurveTo(119,108,33,108,1,47);
      ctx.closePath();ctx.clip();
      const metal=ctx.createRadialGradient(70,32,3,76,47,74);
      for(const [u,color] of [[0,'#95719a'],[.34,'#534062'],[.58,'#362449'],[.89,'#1b1328'],[1,'#100b1a']])metal.addColorStop(u,color);
      ctx.fillStyle=metal;ctx.fillRect(0,0,152,94);
      for(const side of [-1,1]){
        ctx.save();ctx.translate(76,47);ctx.scale(1,side);
        for(let x=-75;x<=75;x+=15)for(const [off,ink] of [[0,'#160e21'],[1.4,'#996677']]){
          ctx.beginPath();ctx.moveTo(x*.48+off,2);ctx.lineTo(x+off,46);
          ctx.strokeStyle=ink;ctx.lineWidth=1.25;ctx.stroke();
        }
        for(const [r,ink,w] of [[47,'#100819',9],[47,'#a96528',5],[46,'#ffe49a',1.4],
          [38,'#e3b37e',1.1],[36,'#281527',1.6]]){
          ctx.beginPath();ctx.moveTo(-76,0);ctx.quadraticCurveTo(0,r*2,76,0);
          ctx.strokeStyle=ink;ctx.lineWidth=w;ctx.stroke();
        }
        ctx.restore();
      }
      // A single bowed seam makes the closed eye legible at a distance.
      for(const [y,ink,w] of [[0,'#100716',15],[0,'#9f5625',11],[-4,'#ffda88',2],
        [4,'#efb756',2],[0,'#250f21',4]]){
        ctx.beginPath();ctx.moveTo(0,47+y);ctx.quadraticCurveTo(76,70+y,152,47+y);
        ctx.strokeStyle=ink;ctx.lineWidth=w;ctx.stroke();
      }
      const grain=ctx.getImageData(0,0,c.width,c.height);
      for(let i=0;i<grain.data.length;i+=4){
        const noise=20*Math.sin(i*2.54+17*Math.cos(i*1.32));
        for(let j=0;j<3;j++)grain.data[i+j]+=noise;
      }
      ctx.putImageData(grain,0,0);
    }else if(key==='pelt'){
      // One repeatable, mipmapped coat tile shared by all skinned actors.
      // Layer dark locks with fine highlights, wrapping across tile edges.
      let seed=268;
      const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      ctx.fillStyle='#9a938c';ctx.fillRect(0,0,512,512);
      ctx.lineCap='round';
      for(let i=0;i<3750;i++){
        const x=random()*512,y=random()*512,dx=29+random()*63;
        const dy=dx*(.32+.29*Math.sin(y*.049+x*.0245)),k=random();
        // The curve stays inside its control hull. Eight pixels cover the
        // highlight offsets, round caps and antialiasing at the wrapped edges.
        for(let tx=x;tx+dx>=-8;tx-=512)for(let ty=y;ty+dy>=-8;ty-=512){
          for(let j=0;j<3;j++){
            ctx.lineWidth=[10,5,1.7][j];
            ctx.strokeStyle=j===0?'rgba(36,30,37,.34)':j===1?'rgba(230,224,211,'+(.13+.52*k)+')':'rgba(255,252,234,'+(.15+.70*k)+')';
            ctx.beginPath();ctx.moveTo(tx,ty+j);
            ctx.quadraticCurveTo(tx+dx*.6,ty+dy*.84+j*1.6,tx+dx,ty+dy);
            ctx.stroke();
          }
        }
      }
      ctx.fillStyle='rgba(176,163,151,.44)';ctx.fillRect(0,0,512,512);
    }else if(key==='shaft'||key==='sheen'){
      // Analytic falloff, with a repeatable amount of broken light across
      // the polished floor and narrow streaks of dust under the clerestory.
      const pixels=ctx.createImageData(c.width,c.height),v=pixels.data;
      for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
        const u=2*x/c.width-1,t=y/c.height,i=4*(y*c.width+x);
        const streak=Math.sin(31*u+.2*Math.sin(t*8))+.5*Math.cos(73*u);
        const wave=Math.sin(y*.87+2*Math.sin(u*4+y*.05))*.5+Math.sin(y*2.73+u*2);
        const shaft=key==='shaft';
        const glow=shaft?Math.exp(-4*u*u)*Math.sin(t*Math.PI)**.7*(1.3-t)*(.82+.18*streak):
          Math.exp(-5*u*u-14*(t-.5)**2)*(.68+.24*wave);
        v[i]=v[i+1]=v[i+2]=255;v[i+3]=255*glow;
      }
      ctx.putImageData(pixels,0,0);
    }else if(key==='caustics'||key==='steam'){
      const img=ctx.createImageData(96,96),pixels=img.data;
      for(let y=0;y<96;y++)for(let x=0;x<96;x++){
        const u=x/48-1,v=y/96,i=4*(y*96+x);
        const drift=u+.24*Math.sin(8*v+u)+.09*Math.cos(23*v+u*4);
        const wave=Math.sin(13*drift+3*v)+Math.cos(36*v+2*Math.sin(9*u))+.52*Math.sin(26*u-32*v);
        const foam=Math.max(0,1-Math.abs(wave)*.82)**4;
        const opacity=key==='caustics' ? .17+.49*foam:
          Math.exp(-9*drift**2)*Math.sin(v*Math.PI)**.9*(.74+.22*wave);
        pixels[i]=pixels[i+1]=pixels[i+2]=255;pixels[i+3]=255*opacity;
      }
      ctx.putImageData(img,0,0);
    }else if(key==='wildfire'){
      // A tapered, turbulent flame. Additive overlap gives hot cores and
      // translucent edges without reusing the metal base of a wall torch.
      const fire=ctx.createImageData(96,96),pixels=fire.data;
      for(let y=0;y<96;y++)for(let x=0;x<96;x++){
        const u=x/48-1,v=y/96,i=4*(y*96+x);
        const drift=u+.19*Math.sin(v*9+u*2)+.06*Math.sin(v*23+u*5);
        const folds=Math.sin(drift*21+v*4)+.52*Math.sin(43*drift-v*17)+.24*Math.sin(x*4+y*2);
        const heat=Math.max(0,1-Math.abs(drift)*1.27-(v-.61)**2*3.2+.17*folds);
        pixels[i]=255;pixels[i+1]=29+154*heat;pixels[i+2]=62*heat*heat;
        pixels[i+3]=255*heat*Math.min(1,(1-v)*6,v*7);
      }
      ctx.putImageData(fire,0,0);
    }else if(key==='honedSteel'){
      // A narrow whetted edge and a darker fuller run along the blade.
      const img=ctx.createImageData(c.width,c.height);
      for(let x=0;x<c.width;x++){
        const u=x/(c.width-1);
        const edge=Math.max(0,1-u*4);
        const grain=5*Math.sin(1.7*x)+3*Math.cos(3.1*x);
        for(let y=0;y<c.height;y++){
          const v=y/(c.height-1);
          const value=91+112*edge+43*u+grain+12*Math.cos(6*v+u*.8);
          const i=(y*c.width+x)*4;
          img.data[i]=value;img.data[i+1]=value;img.data[i+2]=value;img.data[i+3]=255;
        }
      }
      ctx.putImageData(img,0,0);
    }else if(key==='bone'){
      // Opaque neutral grain keeps the existing bone tints and light response.
      // Bake one small tile once; never generate noise in the render loop.
      const img=ctx.createImageData(c.width,c.height),pixels=img.data;
      let seed=421;
      for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
        seed=(Math.imul(1664525,seed)+1013904223)>>>0;
        const u=x/c.width,v=y/c.height,i=4*(y*c.width+x);
        const grain=(seed/4294967296-.5)*5;
        const mottling=8*Math.sin(6*u+1.3*Math.sin(5*v))+4*Math.cos(9*v-4*u);
        const pores=Math.max(0,Math.sin(13*u+2*Math.sin(7*v))+.55*Math.cos(11*v+u))**4;
        const shade=Math.max(156,Math.min(255,242+grain+mottling-4*pores));
        pixels[i]=pixels[i+1]=pixels[i+2]=shade;pixels[i+3]=255;
      }
      ctx.putImageData(img,0,0);
    }else if(key==='plain'){
      ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);
    }else{
      const color=key==='shade'?'0,0,4':key==='aura'?'52,240,255':key==='attack'?'255,42,7':'255,137,34';
      const grad=ctx.createRadialGradient(48,48,0,48,48,48);
      for(const [t,alpha] of [[0,.97],[.25,.64],[.58,.21],[1,0]])grad.addColorStop(t,'rgba('+color+','+alpha+')');
      ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);
    }
    const res={c,tile:material,kind:material||key==='plain'||key==='bone'||key==='honedSteel'?0:key==='shade'?3:['aura','attack','glare','shaft','sheen','caustics','steam','wildfire','battleCry','blessing'].includes(key)?4:2};
    textures.set(key,res);return res;
  }
  const vertex=`
    attribute vec3 pos, tint;
    attribute vec2 uv;
    uniform vec3 eye, right, up, forward;
    uniform vec2 scale;
    varying vec3 delta, rgb;
    varying vec2 coord;
    void main(){
      vec3 d=pos-eye;
      float z=dot(d,forward);
      gl_Position=vec4(dot(d,right)*scale.x,dot(d,up)*scale.y,z*1.004-0.166,z);
      coord=uv; rgb=tint; delta=d;
    }`;
  const fragment=`
    precision highp float;
    varying vec3 delta,rgb;
    varying vec2 coord;
    uniform sampler2D tex;
    uniform vec3 mist;
    uniform vec4 lamps[8];
    uniform float flicker,spell,baked,opacity;
    uniform int mode;
    void main(){
      vec4 t=texture2D(tex,coord);
      if(t.a<0.024||((mode==2||mode==5)&&t.a<.33)) discard;
      float dd=dot(delta,delta);
      vec3 light=vec3(.295,.355,.45)+mist*.47;
      vec3 surface=vec3(0.);
      vec3 viewRay=-normalize(delta);
      float slope=1.;
      #ifdef RELIEF
        if(mode==0){
          vec3 tangent=dFdx(delta),bitangent=dFdy(delta);
          vec3 N=normalize(cross(tangent,bitangent));
          float height=dot(t.rgb,vec3(.22,.68,.10));
          vec3 bump=normalize(tangent)*dFdx(height)+normalize(bitangent)*dFdy(height);
          surface=normalize(N-bump*.77);
          slope=.73+.44*abs(dot(viewRay,surface));
        }
      #endif
      vec3 hand=delta+vec3(.27,.0,.03);
      light+= (vec3(1.17,.70,.32)*flicker*slope+vec3(.14,1.,1.46)*spell)/(1.+.16*dot(hand,hand));
      for(int i=0;i<8;i++){
        vec3 v=lamps[i].xyz-delta;
        float k=lamps[i].w;
        vec3 hue=k>0.?vec3(1.8,.82,.23):vec3(.07,.95,1.43);
        float ndl=1.;
        #ifdef RELIEF
          if(mode==0){
            vec3 L=normalize(v);
            ndl=.43+.82*max(dot(surface,L),0.);
            float glint=max(dot(normalize(L+viewRay),surface),0.);
            ndl+=.72*glint*glint*pow(glint,12.);
          }
        #endif
        light+=hue*abs(k)*ndl/(1.+.58*dot(v,v));
      }
      float fog=1.-exp(-.00175*dd);
      if(mode==2)light=mix(light,vec3(1.06),.68);
      // Static masonry already carries diffuse bounce and contact shade.
      // Keep movable torches, relief glints and spells responsive on top.
      light=mix(light,vec3(.39,.41,.44)+.32*light,baked);
      vec3 c=t.rgb*rgb*light;
      if(mode==3||mode==4){ gl_FragColor=vec4(t.rgb*rgb,t.a*(1.-fog)*opacity);return;}
      if(mode==5){
        float l=dot(t.rgb*rgb,vec3(.28,.6,.12));
        float edge=0.;
        #ifdef RELIEF
          edge=pow(1.-abs(dot(normalize(cross(dFdx(delta),dFdy(delta))),viewRay)),2.);
        #endif
        vec3 ice=vec3(.02,.18,.24)+vec3(.69,1.16,1.32)*l+
          vec3(.16,.50,.55)*edge+vec3(.22,.28,.22)*l*l;
        gl_FragColor=vec4(mix(ice,mist,fog),(.71+.16*edge)*opacity);
        return;
      }
      vec2 v=coord-floor(coord);
      if(mode==0) c*=.98+.02*smoothstep(0.,.08,min(min(v.x,v.y),min(1.-v.x,1.-v.y)));
      c=mix(c,mist,fog);
      gl_FragColor=vec4(c,1.);
    }`;
  function gpu(){
    let gl=null;
    try{gl=scene.getContext('webgl',{alpha:false,antialias:true,depth:true,preserveDrawingBuffer:false});}catch{}
    if(!gl)return null;
    const relief=gl.getExtension('OES_standard_derivatives');
    const frag=relief?'#extension GL_OES_standard_derivatives : enable\n#define RELIEF\n'+fragment:fragment;
    const prog=gl.createProgram();
    for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,frag]]){
      const sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(prog,sh);
    }
    gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const U={};
    for(const k of ['eye','scale','forward','right','up','mode','mist','flicker','spell','baked','opacity','lamps[0]'])U[k]=gl.getUniformLocation(prog,k);
    const props=['pos','uv','tint'].map(name=>gl.getAttribLocation(prog,name));
    for(const idx of props)gl.enableVertexAttribArray(idx);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    const cache=new Map();
    const slots=new Map();
    const dyn=gl.createBuffer();
    let mask=false;
    function bind(key,opacity=1){
      const tex=texture(key);
      if(!cache.has(key)){
        const id=gl.createTexture();cache.set(key,id);
        gl.bindTexture(gl.TEXTURE_2D,id);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tex.c);
        const wrap=tex.tile?gl.REPEAT:gl.CLAMP_TO_EDGE;
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,tex.tile?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
        if(tex.tile)gl.generateMipmap(gl.TEXTURE_2D);
      }else gl.bindTexture(gl.TEXTURE_2D,cache.get(key));
      gl.uniform1i(U.mode,tex.kind);
      if(tex.kind>=3)gl.uniform1f(U.opacity,opacity);
      if(tex.kind===5){
        if(mask){
          gl.disable(gl.BLEND);gl.depthMask(true);
        }else{
          gl.enable(gl.BLEND);gl.depthMask(false);
          gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
        }
      }else if(tex.kind>=3){
        gl.enable(gl.BLEND);gl.depthMask(false);
        gl.blendFunc(gl.SRC_ALPHA,tex.kind===4?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);
      }else{gl.disable(gl.BLEND);gl.depthMask(true);}
    }
    const spiritBuffers=[];
    function draw(o,stream){
      if(stream){
        gl.bindBuffer(gl.ARRAY_BUFFER,dyn);gl.bufferData(gl.ARRAY_BUFFER,o.data,gl.DYNAMIC_DRAW);
      }else{
        let slot=slots.get(o);
        const changed=!slot||slot.revision!==o.revision;
        if(!slot){slot={id:gl.createBuffer(),revision:o.revision};slots.set(o,slot);}
        gl.bindBuffer(gl.ARRAY_BUFFER,slot.id);
        // Settled actors keep their batch identity when their mesh is rebuilt.
        if(changed){gl.bufferData(gl.ARRAY_BUFFER,o.data,gl.STATIC_DRAW);slot.revision=o.revision;}
      }
      paint(o);
    }
    function paint(o){
      bind(o.key,o.opacity);
      gl.vertexAttribPointer(props[0],3,gl.FLOAT,false,32,0);
      gl.vertexAttribPointer(props[1],2,gl.FLOAT,false,32,12);
      gl.vertexAttribPointer(props[2],3,gl.FLOAT,false,32,20);
      gl.drawArrays(gl.TRIANGLES,0,o.data.length/8);
    }
    return {reset(){
      for(const {id} of slots.values())gl.deleteBuffer(id);slots.clear();
      for(const id of spiritBuffers)gl.deleteBuffer(id);
      spiritBuffers.length=0;
    },draw(cam,stat,dynamic){
      gl.viewport(0,0,scene.width,scene.height);
      gl.depthMask(true);gl.clearColor(...cam.mist,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      for(const k of ['eye','forward','right','up','mist'])gl.uniform3fv(U[k],cam[k]);
      gl.uniform2fv(U.scale,cam.scale);gl.uniform4fv(U['lamps[0]'],cam.lamps);
      gl.uniform1f(U.flicker,cam.flicker);gl.uniform1f(U.spell,cam.spell);
      gl.uniform1f(U.baked,1);
      for(const o of stat)draw(o,false);
      gl.uniform1f(U.baked,0);
      for(const o of dynamic)if(texture(o.key).kind<3)draw(o,!o.settled);
      // Depth prepass keeps only the nearest surface of a translucent body.
      const spirits=dynamic.filter(o=>texture(o.key).kind===5);
      if(spirits.length){
        mask=true;gl.colorMask(false,false,false,false);
        // Each batch keeps its pose through both passes, even when several
        // brothers use the same texture. Refresh every visible slot next frame.
        for(let i=0;i<spirits.length;i++){
          const buffer=spiritBuffers[i]??=gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
          gl.bufferData(gl.ARRAY_BUFFER,spirits[i].data,gl.DYNAMIC_DRAW);
          paint(spirits[i]);
        }
        mask=false;gl.colorMask(true,true,true,true);gl.depthFunc(gl.EQUAL);
        for(let i=0;i<spirits.length;i++){
          gl.bindBuffer(gl.ARRAY_BUFFER,spiritBuffers[i]);
          paint(spirits[i]);
        }
        gl.depthFunc(gl.LEQUAL);
      }
      for(const o of dynamic){
        const kind=texture(o.key).kind;
        if(kind===3||kind===4)draw(o,true);
      }
    }};
  }
  let slowFrames=0;
  function adapt(ms){
    if(renderer.soft)return;
    // At single-digit frame rates, the normal 105-frame window takes
    // many seconds. Require sustained load so a single pause costs nothing.
    slowFrames=ms>=90?slowFrames+1:0;
    if(slowFrames>=3&&resolution>.57){
      slowFrames=0;
      averaged=17;counted=0;
      resolution=Math.max(.57,resolution-.22);
      resize();
      return;
    }
    if(!ms||ms>180)return;
    averaged=.93*averaged+.07*ms;
    if(++counted<105)return;
    counted=0;
    const old=resolution;
    if(averaged>26)resolution=Math.max(.57,resolution-.13);
    else if(averaged<17.9)resolution=Math.min(1,resolution+.055);
    if(old!==resolution)resize();
  }
  function resize(){
    // Responsive layout can briefly collapse either axis. Keep projection finite
    // until the next resize restores the actual dimensions.
    w=Math.max(1,$('game').clientWidth);h=Math.max(1,$('game').clientHeight);
    const scale=renderer.soft?Math.min(1,560/w,430/h):resolution*Math.min(devicePixelRatio||1,1.65,1940/w,1260/h);
    const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale));
    // Setting either canvas dimension resets its backing buffer, even when
    // unchanged. Layout-only resizes still update w/h for projection.
    if(scene.width!==width)scene.width=width;
    if(scene.height!==height)scene.height=height;
  }
  // Shrink a wall flame as the rear lens passes its bracket. Keep the
  // actual light on the stone and the characters at full strength.
  function torchScale(depth){
    if(depth<=.18)return 0;
    if(depth>=.85)return 1;
    const u=(depth-.18)/.67;
    return u*u*(3-2*u);
  }
  function rearView(g,eye,opening=0){
    // Anchor the boom to stance height. First-person eye bob can cross
    // the helmet cutoff twice per step even when aim stays fixed.
    const chase=g.behindCamera({...eye,z:g.eyeZ});
    // Lift the fresh rear view above the fallen brothers. Keep the same
    // aim point 3.5 metres ahead and ease down before the boom retracts.
    if(opening>0&&chase.distance>1.25){
      const room=clamp((chase.distance-1.25)/1.35,0,1);
      const lift=Math.min(.65*opening*room,Math.max(0,g.world.floorAt(chase.x,chase.y)+2.65-chase.z));
      const depth=3.5+chase.distance;
      chase.z+=lift;
      chase.pitch=Math.atan2(depth*Math.tan(chase.pitch)-lift,depth);
    }
    // Keep the aim point clear when a wall closes in or Macar looks
    // down at a nearby object. Resume the saved view once clear.
    if(g.rearViewClear)return g.rearViewClear(chase)?chase:null;
    // Preserve the same helmet cutoff with a cached pre-brace world script.
    if(chase.distance<=1.25||
      chase.pitch-Math.atan2(g.z+(g.sneak?1.20:1.48)-chase.z,chase.distance+(g.sneak ? .25:0))<.045)return null;
    return chase;
  }
  // Trace an angular fan through the actual portals. Expand the apertures
  // slightly to retain the jambs and the last metre either side of a doorway.
  function sight(g,aspect,fx,p=g.p){
    const seen=new Set([g.area.ix]);
    const spread=Math.min(Math.PI,Math.atan(1/fx)+.28+Math.abs(p.pitch)*.95);
    for(let i=-44;i<=44;i++){
      const yaw=p.yaw+spread*i/44,sn=Math.sin(yaw),cs=Math.cos(yaw);
      for(let k=.12;k<36;k+=.57){
        const x=p.x+k*sn,y=p.y-k*cs,c=g.world.cell(x,y);
        if(!c)break;
        seen.add(c.ix);
        const u=x-c.x,v=y-c.y,U=Math.abs(u),V=Math.abs(v);
        if(Math.max(U,V)<c.size-.14)continue;
        const d=U>V?(u>0?1:3):(v>0?2:0);
        if(c.exits[d]<0){
          if(c.secret?.d===d&&g.floor.open[c.ix]&&Math.min(U,V)<1.45)continue;
          break;
        }
        if(Math.min(U,V)>2.08)break;
        seen.add(c.exits[d]);
      }
    }
    return seen;
  }
  function spiritFade(distance,span){
    const t=clamp((distance-.92)/span,0,1);
    return t*t*(3-2*t);
  }
  // Fade the whole companion at once, including the shield and aura.
  // Smooth distance and bearing curves keep turns independent of frame rate.
  function companionOpacity(depth,side,{p,mobs,world},scout,nearFade=1,blockedFade=1){
    if(depth<=0)return nearFade;
    const aimClearance=clamp(Math.max((Math.abs(side)-.18*depth)/(.38+.18*depth),(depth-2.65)/1.65),0,1);
    let foeClearance=1;
    // A flank can also cover a close foe. Measure the spirit's distance
    // along and across the sightline, so turning alone cannot break overlap.
    const x=scout.x-p.x,y=scout.y-p.y;
    for(const m of mobs){
      if(foeClearance===0)break;
      if(m.hp<=0)continue;
      const d=dist(p,m);
      if(d<=0||d>=4.3)continue;
      const u=(m.x-p.x)/d,v=(m.y-p.y)/d;
      const along=x*u+y*v,across=Math.abs(x*v-y*u);
      // Shields and outstretched arms can still cross a foe when both
      // actors stand abreast. Ease out only once the shield is behind it.
      if(along<=0||along>=d+.36)continue;
      const edge=Math.max(0,(across-.30)/.62,(along-d+.04)/.40,(d-3.15)/1.15);
      if(edge<foeClearance&&world.clear(p,m))foeClearance=edge;
    }
    // Keep the stronger fade for a foe directly behind the aim point.
    // Away from the reticle leave enough of the spirit to read its pose.
    const t=Math.min(aimClearance,foeClearance);
    const cover=1-Math.max(aimClearance,foeClearance);
    if(t===1)return nearFade;
    // Retain the longer fade only where a spirit could obscure a target.
    const clear=t*t*(3-2*t);
    const fade=blockedFade+(nearFade-blockedFade)*clear;
    return fade*(.37+.63*clear-.17*cover*cover*(3-2*cover));
  }
  // Work in the wall frame. The outer strands and the rock skirt meet
  // the masonry while the centre stands proud of it, even from the side.
  function webSite(a,quad,at,t,release){
    const silk=[.69,.87,1.12],silver=[.95,1.19,1.47];
    function thread([x,y,z],[u,v,w],r,col=silk){
      const k=r/Math.hypot(x-u,y-v),dx=k*(y-v),dy=k*(u-x);
      quad('plain',at(x-dx,y-dy,z),at(u-dx,v-dy,w),at(u+dx,v+dy,w),at(x+dx,y+dy,z),col);
    }
    const spokes=12;
    function knot(i,r){
      const angle=i*2*Math.PI/spokes+.13;
      const radius=r*(1+.095*Math.sin(i*2.7));
      return [1.1*radius*Math.cos(angle),1.29+1.15*radius*Math.sin(angle),.22-.48*r*r*r];
    }
    for(let i=0;i<spokes;i++){
      const next=(i+1)%spokes,tip=knot(i,a.spent ? .61+.1*Math.sin(i*4) : .17);
      let outer=knot(i,1);
      for(const r of [.9,.73,.55,.37]){
        if(a.spent&&r<.65)break;
        const p=knot(i,r),q=knot(next,r);
        thread(outer,p,.01,silver);
        outer=p;
        if(a.spent&&i%4===1)continue;
        const mid=[(p[0]+q[0])*.47,1.29+(p[1]+q[1]-2.58)*.47-.02,p[2]+.025];
        thread(p,mid,.008);thread(mid,q,.008);
      }
      thread(outer,tip,.01,silver);
      if(a.spent)thread(tip,[tip[0]+.045,tip[1]-.23,tip[2]+.025],.008);
    }
    const face=(key,x,z,r,d,c)=>quad(key,at(x-r,z-r,d),at(x+r,z-r,d),at(x+r,z+r,d),at(x-r,z+r,d),c);
    if(a.spent){
      if(!release)return;
      // Leave the torn strands behind as the captive rises into silver dust.
      const u=clamp((1.05-release)/.82,0,1),lift=u*u*(3-2*u);
      const x=-.36*lift,z=1.29+.48*lift,d=.24+.22*lift;
      const size=clamp((release-.24)/.38,0,1);
      if(size)face('pixie',x,z,.57*size,d,1.08);
      face('aura',x,z,.81-.42*lift,d-.013,(.45+.48*lift)*Math.min(1,release*3));
      for(let i=0;i<6;i++){
        const phase=clamp((1.08-release-.052*i)/.78,0,1);
        if(!phase||phase===1)continue;
        const angle=i*2.4,r=.12+.37*phase;
        face('aura',x+r*Math.cos(angle),z+r*Math.sin(angle)-.22*phase,
          .067,d+.03,2.4*Math.sin(phase*Math.PI));
      }
      return;
    }
    face('aura',0,1.28,.88,.225,.45);
    face(a.art,0,1.29,.57,.24,1.08);
    // Cross the lower wings with bands, leaving the face free.
    for(let i=0;i<9;i++){
      const z=.79+i*.063;
      const l=knot(8-Math.floor(i/3),i%3===0 ? .55 : .37);
      const r=knot((10+Math.floor(i/3))%spokes,i%3===1 ? .55 : .37);
      const m=[.04,z,.305];
      thread(l,m,.01,silver);thread(m,r,.01);
    }
    for(let i=0;i<8;i++){
      const u=(t*.38+i*.39)%1;
      face('aura',.47*Math.sin(i*4.3+u),.78+u,.071,.33,1.65*Math.sin(u*Math.PI));
    }
  }
  // Four raised claws surround the painted ruby. Their tips catch fire only
  // when the same door is in reach and unguarded, matching Touch the ruby.
  function rubySetting(a,cs,sn,ready,t,{triangle,card}){
    const z=a.z+1.15;
    const at=(x,y,d)=>[a.x+cs*(x+.018)-sn*d,a.y+sn*(x+.018)+cs*d,z+y];
    const shade=[.46,.23,.19],amber=[1.38,.72,.24],rim=[1.96,1.65,.94];
    for(const [u,v] of [[1,0],[0,1],[-1,0],[0,-1]]){
      const p=(r,w,d)=>at(u*(.3+r)-v*w,v*(.39+r)+u*w,d);
      const tip=p(-.095,0,.056),heel=p(.126,0,.009),peak=p(.019,0,.096);
      for(const s of [-1,1]){
        const wing=p(.035,s*.082,.016);
        triangle('gold',tip,wing,peak,s*u-v>0?rim:amber,.09,.09);
        triangle('iron',heel,wing,peak,s*u-v>0?amber:shade,.09,.09);
      }
      if(ready){
        const [x,y,h]=p(-.059,0,.083);
        card('glare',{x,y},h-.11,.22,.22,[2.25,1.3,.48]);
      }
    }
    if(ready){
      const [x,y,h]=at(0,0,.04),size=.64+.09*Math.sin(t*3);
      card('glare',{x,y},h-size/2,size,size,[1.8,.78,.42]);
    }
  }

  // Hang a turquoise waymark on the chain above the open platform.
  // The last floor's stair landing carries a smaller copy of the lift.
  function returnCrest(a,cs,sn,{quad,triangle,card}){
    const k=a.h/2.15,z=a.z+1.79*k;
    const at=(x,h,d)=>[a.x+k*(cs*x-sn*d),a.y+k*(sn*x+cs*d),z+k*h];
    const corners=[[0,.35],[.3,0],[0,-.35],[-.3,0]];
    const rim=(i,r,d)=>at(corners[i][0]*r,corners[i][1]*r,d);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      quad('oak',rim(i,1,.012),rim(j,1,.012),rim(j,.89,.054),rim(i,.89,.054),
        i===3?[2.4,2,.92]:[1.14,.72,.45],.38,.06);
      quad('oak',rim(i,.89,.054),rim(j,.89,.054),rim(j,.76,.039),rim(i,.76,.039),
        i===1?[3,2.1,.62]:[1.82,1.46,.61],.32,.05);
      triangle('basalt',rim(i,.76,.039),rim(j,.76,.039),at(0,0,.064),
        i<2?[.09,.26,.4]:[.15,.54,.74],.31,.28);
    }
    for(const s of [-1,1]){
      const wing=(u,h)=>at(s*u,h,.078);
      quad('plain',wing(0,.18),wing(.156,-.01),wing(.156,-.097),wing(0,.061),s>0?[.12,1.78,2.6]:[.42,2.86,3.3]);
      triangle('plain',wing(0,.018),wing(.071,-.063),wing(0,-.17),s>0?[.045,.89,1.4]:[.3,1.7,2.5],1,1);
    }
    card('aura',a,z-.4*k,.8*k,.8*k,[.33,.38,.55],.088*k);
  }

  // The painted lift faces the camera. Seat crossed iron bars on its two
  // uprights and stand the brass lock proud of both, even on a sloped stair.
  function stairLock(a,cs,sn,{quad,triangle,shadedQuad}){
    // Clear the landing flame, offset 24 cm from the centre of the lift.
    const at=(x,h,d)=>[a.x+cs*x-sn*(.24+d),a.y+sn*x+cs*(.24+d),a.z+h];
    const black=[.12,.14,.19],iron=[.55,.71,.92],edge=[1.43,1.64,1.87];
    const bronze=[.69,.4,.24],brass=[1.74,1.08,.38],glint=[2.1,1.86,1.2];
    function bar(s,d){
      const p=(u,v,b=0)=>at(u-s*.6*v,.66+s*.65*u+v,d+b);
      const strip=(v,w,b,c,tone)=>quad('iron',p(-.55,v,b),p(.55,v,b),p(.55,w,c),p(-.55,w,c),tone,.89,.1);
      strip(-.076,-.049,0,.025,black);
      strip(-.049,.045,.025,.025,iron);
      strip(.045,.069,.025,0,edge);
      for(const u of [-.49,.49]){
        const cap=p(u,0,.048);
        const rim=i=>p(u+.036*Math.cos(i),.036*Math.sin(i),.026);
        for(let i=0;i<4;i++){
          const t=i*Math.PI/2;
          triangle('gold',rim(t),rim(t+Math.PI/2),cap,i<2?glint:bronze,.08,.06);
        }
      }
    }
    bar(-1,.014);bar(1,.049);

    // Rounded shackle with a dark inner wall and a polished ridge.
    for(let i=0;i<10;i++){
      const p=(j,r,d)=>at(r*Math.cos(j*Math.PI/10),.744+r*Math.sin(j*Math.PI/10),d);
      const band=(r,s,b,c,tone)=>quad('iron',p(i,r,b),p(i,s,c),p(i+1,s,c),p(i+1,r,b),tone);
      band(.085,.105,.081,.12,black);
      band(.105,.144,.12,.12,edge);
      band(.144,.16,.12,.084,iron);
    }
    // Chamfer the corners of the lock case and bevel the lip around its face.
    const corners=[[-.145,-.14],[.145,-.14],[.183,-.10],[.183,.10],
      [.145,.14],[-.145,.14],[-.183,.10],[-.183,-.10]];
    const ring=(i,k,d)=>at(k*corners[i][0],.619+k*corners[i][1],d);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      quad('iron',ring(i,1,.087),ring(j,1,.087),ring(j,1,.133),ring(i,1,.133),black);
      quad('gold',ring(i,1,.133),ring(j,1,.133),ring(j,.83,.16),ring(i,.83,.16),i>=3&&i<=5?glint:bronze);
    }
    // Carry one patch of grain over all three parts of the octagonal face.
    const face=corners.map(([u,v],i)=>[...ring(i,.83,.16),.5+u*2.5,.5-v*3,...brass.map(c=>c*(.87+v*1.6))]);
    for(const [i,j,k,l] of [[0,1,2,7],[7,2,3,6],[6,3,4,5]]){
      shadedQuad('honedSteel',face[i],face[j],face[k],face[l]);
    }
    for(const u of [-.111,.111]){
      for(const h of [.548,.69]){
        const stud=(x,y)=>at(u+x,h+y,.166);
        const left=stud(-.018,0),right=stud(.018,0);
        triangle('iron',left,right,stud(0,.018),glint,.05,.05);
        triangle('iron',right,left,stud(0,-.018),black,.05,.05);
      }
    }
    const hole=(x,h)=>at(x,h,.17);
    quad('plain',hole(-.036,.535),hole(.036,.535),hole(.016,.634),hole(-.016,.634),black);
    const lip=j=>hole(.046*Math.cos(j*Math.PI/4),.649+.046*Math.sin(j*Math.PI/4));
    const key=hole(0,.649);
    for(let i=0;i<8;i++)triangle('plain',lip(i),lip(i+1),key,black,1,1);
  }

  // The outside edge follows crossesPlate's 0.68 m trigger. The piston
  // drops into its collar when spent, taking the warning teeth with it.
  const treadRing=Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12),Math.sin(i*Math.PI/12)]);
  function pressurePlate(plate,z,spent,shadedQuad){
    const top=spent ? .026 : .116;
    const iron=spent?[.56,.64,.69]:[1.48,.45,.24];
    const lip=spent?[.9,1,1.06]:[1.9,1.37,.69];
    const dark=[.14,.16,.18],edge=[.38,.42,.48];
    // Clear the palace carpet at +.018 m. Project the same iron grain across the whole tread and bevel.
    const at=(x,y,h,tone)=>[plate.x+x,plate.y+y,z+.014+h,.5+x*.72,.5-y*.72,...tone];
    function rim(i,r,h,tone){
      const [x,y]=treadRing[i%24];
      return at(x*r,y*r,h,tone);
    }
    const center=at(0,0,top,iron);
    for(let i=0;i<24;i++){
      const j=i+1;
      const outer=k=>rim(k,.68,.009,dark);
      const ridge=k=>rim(k,.63,.045,lip);
      const seam=k=>rim(k,.54,.016,dark);
      const face=k=>rim(k,.49,top,iron);
      shadedQuad('iron',outer(i),outer(j),ridge(j),ridge(i));
      shadedQuad('iron',ridge(i),ridge(j),seam(j),seam(i));
      shadedQuad('iron',seam(i),seam(j),face(j),face(i));
      shadedQuad('iron',face(i),face(j),center,center);
      if(!spent&&i%3===0){
        const tip=rim(i,.33,top+.004,[2.5,1.82,.72]);
        shadedQuad('gold',rim(i+23,.46,top+.004,lip),rim(i+1,.46,top+.004,lip),tip,tip);
      }
    }
    // Recessed steam vents with a worn metal edge on the far side.
    for(let i=-2;i<=2;i++){
      const y=i*.11,w=.29-Math.abs(i)*.043;
      const slot=(x,v,tone)=>at(x,y+v,top+.006,tone);
      shadedQuad('iron',slot(-w,-.036,lip),slot(w,-.036,lip),slot(w,-.021,edge),slot(-w,-.021,edge));
      shadedQuad('iron',slot(-w,-.021,dark),slot(w,-.021,dark),slot(w,.033,dark),slot(-w,.033,dark));
    }
  }
  function goldenNest(a,quad,shadedQuad,at,t){
    // The two strands trade places over each reed. Vary the lip enough to
    // break the silhouette without opening gaps into the floor below.
    const n=16,rim=[],bed=at(0,.105,0);
    quad('shade',at(-1,.018,.94),at(1,.018,.94),at(1,.018,-.94),at(-1,.018,-.94));
    for(let i=0;i<n;i++){
      const angle=i*2*Math.PI/n,x=Math.cos(angle),y=.92*Math.sin(angle);
      const bump=.023*Math.sin(5*angle),z=.28+.032*Math.cos(3*angle);
      const weave=i%2?.027:-.027;
      const reed=(r,h)=>at(x*(r+bump),h,y*(r+bump));
      rim.push([reed(.34,.11),reed(.54,z-.049),reed(.69,z),reed(.72+weave,z-.069),
        reed(.65-weave,.114),reed(.55,.009)]);
    }
    for(let i=0;i<n;i++){
      const p=rim[i],q=rim[(i+1)%n],k=.95+.16*Math.sin(i*4.1);
      quad('oak',bed,p[0],q[0],bed,.73*k,.38,.14);
      quad('oak',p[0],p[1],q[1],q[0],.86*k,.14,.36);
      quad('oak',p[1],p[2],q[2],q[1],[1.72*k,1.44*k,1.07*k],.11,.49);
      for(let j=2;j<5;j++){
        const light=(j===2?1.26:j===3?.94:.61)*k;
        quad('oak',p[j],p[j+1],q[j+1],q[j],[1.25*light,light,.78*light],.09,.48);
      }
      // Pale straw passes diagonally over the dark willow.
      const end=rim[(i+2)%n][2];
      const split=(v,w,f)=>v.map((c,j)=>c+(w[j]-c)*f);
      quad('bone',p[3],split(p[3],p[2],.26),end,split(end,rim[(i+2)%n][3],.27),[.57*k,.34*k,.12*k]);
    }
    if(a.spent)return;
    // Wider below the equator. The dark reflected horizon separates the
    // warm crown from the copper bounce off the woven lining.
    const profile=[[0,0],[.13,.78],[.32,1],[.48,.99],[.62,.92],[.81,.71],[.94,.41],[1,0]];
    const gold=[[.33,.12,.02],[.94,.44,.06],[.56,.21,.03],[.72,.36,.06],
      [1.28,.79,.16],[1.42,1.05,.34],[1.16,.67,.14],[1.48,1.17,.52]];
    const facets=12;
    const ring=Array.from({length:facets},(_,i)=>{
      const angle=i*2*Math.PI/facets;
      return [Math.cos(angle),Math.sin(angle)];
    });
    for(const [x,y,r,h,lean] of [[0,-.26,.25,.79,-.036],[-.257,.165,.222,.64,-.083],[.24,.176,.23,.69,.075]]){
      const contact=r*1.34;
      quad('shade',at(x-contact,.119,y+contact),at(x+contact,.119,y+contact),
        at(x+contact,.119,y-contact),at(x-contact,.119,y-contact));
      let prev;
      for(let j=0;j<profile.length;j++){
        const [u,w]=profile[j];
        const [red,green,blue]=gold[j];
        const row=ring.map(([cx,cy])=>{
          const k=1+w*(-.33*cx+.16*cy+.09*cx*cy);
          const shine=j>=4?Math.pow(Math.abs(cy*.866-cx*.5),16)*(j===5?.69:.13)*w:0;
          return [...at(x+lean*u+r*w*cx,.104+h*u,y+r*w*cy),.34+.08*w*cx,.58-.16*u,
            red*k+shine,green*k+shine,blue*k+shine];
        });
        if(j)for(let i=0;i<facets;i++){
          const next=(i+1)%facets;
          shadedQuad('bone',prev[i],prev[next],row[next],row[i]);
        }
        prev=row;
      }
      const glint=.084+.058*Math.max(0,Math.sin(t*2+13*x))**6;
      const u=x+lean*.8-.48*r,z=.104+.8*h,d=y+.61*r;
      quad('glare',at(u-glint,z-glint,d),at(u+glint,z-glint,d),
        at(u+glint,z+glint,d),at(u-glint,z+glint,d),[1.16,1.63,2.17]);
    }
  }
  function oreChips(quad,at,remaining,impact){
    const age=.55-remaining;
    // Split both minerals from their sockets. Chips vanish before reaching
    // the floor so there is no suggestion of a second pickup.
    for(let i=0;i<18;i++){
      const seconds=age-.009*(i%5);
      if(seconds<0)continue;
      const blue=i%2,side=i%3-1,angle=i*2.4;
      const x=.39*side+.13*blue+Math.cos(angle)*(.06+seconds*1.15);
      const z=.88+.43*side+.13*blue+seconds*(.68+.69*Math.sin(angle)-4.9*seconds);
      const d=.33+seconds*(.55+.16*(i%4)),r=(.032+.011*(i%4))*Math.min(1,remaining*5);
      if(z<2*r)continue;
      const spin=angle+seconds*(8+i%6),u=r*Math.cos(spin),v=r*Math.sin(spin);
      const a=at(x-u,z-v,d),b=at(x+v,z-u,d),c=at(x+u,z+v,d),tip=at(x-v,z+u,d+r);
      quad('iron',a,b,c,c,blue?[.6,1.6,2.8]:[1.6,1.1,.62]);
      quad('iron',a,c,tip,tip,blue?[1.8,2.6,3.4]:[2.5,1.8,.95]);
    }
    if(age<.16){
      const r=.25+age,[x,z]=impact;
      quad('aura',at(x-r,z-r,.46),at(x+r,z-r,.46),at(x+r,z+r,.46),at(x-r,z+r,.46),2*(1-age/.16));
    }
  }
  function oreSeam(a,quad,at,t,remaining,impact){
    // Jagged fracture climbing the rock. Leave the dark pockets behind
    // after mining, with a broken lip around the former mineral deposits.
    for(const [x,z,w,h,lean] of [[-.45,.48,.42,.46,-.13],[.03,.88,.56,.56,.13],[.41,1.44,.44,.57,.12],[-.16,1.28,.31,.37,-.09]]){
      const ring=(i,r,d)=>{
        const theta=i*Math.PI/4;
        r*=.98+.11*Math.sin(theta*3+z*2);
        const v=Math.sin(theta)*r;
        return at(x+Math.cos(theta)*r*w+v*lean,Math.max(.01,z+h*v),d);
      };
      for(let i=0;i<8;i++){
        const j=(i+1)%8,k=.93+.17*Math.sin(i*2.3+z*8);
        const rim=n=>ring(n,.59,.19+.048*Math.cos(n*Math.PI+z*16));
        quad('basalt',ring(i,1,-.28),ring(j,1,-.28),rim(j),rim(i),[1.29*k,1.13*k,1.01*k],.52,.4);
        quad('basalt',rim(i),rim(j),at(x,z,.02),at(x,z,.02),.43*k,.43,.42);
      }
    }
    if(a.spent&&!(remaining>.55)){
      if(remaining>0)oreChips(quad,at,remaining,impact);
      return;
    }
    for(const [x,z,r,blue] of [[-.55,.44,.18,0],[-.31,.55,.16,1],[-.14,.82,.24,0],[.15,.92,.23,1],
      [.34,1.31,.18,0],[.48,1.56,.17,1],[-.18,1.36,.13,1]]){
      const poly=(i,k,d)=>{
        const angle=i*Math.PI/3+z*2;
        const scale=r*k*(.88+.15*Math.cos(angle*3+x*4));
        return at(x+scale*Math.cos(angle),z+scale*1.48*Math.sin(angle),d);
      };
      const peak=at(x-.15*r,z+.33*r,.21+r);
      for(let i=0;i<6;i++){
        const j=(i+1)%6,k=[.89,1.31,1.12,.73,.42,.66][i];
        const col=blue?[.62*k,1.48*k,2.3*k]:[1.4*k,1.07*k,.83*k];
        const p=poly(i,.81,.21+.46*r),q=poly(j,.81,.21+.46*r);
        quad('iron',poly(i,1,.043),poly(j,1,.043),q,p,col,.37,.37);
        quad('iron',p,q,peak,peak,col.map(v=>v*1.48),.42,.42);
      }
      if(blue){
        const k=.09+.16*Math.max(0,Math.sin(2*t+z*9))**6;
        quad('aura',at(x-k,z-k,.22+r),at(x+k,z-k,.22+r),at(x+k,z+k,.22+r),at(x-k,z+k,.22+r),1.27);
      }
    }
  }
  // Excavate the soil around a fixed coffer. The centre drops with each
  // pass while loosened earth collects at the rim, above the intact floor.
  function digSite(a,quad,model){
    const stage=Math.min(2,a.stage),level=[.46,.275,.06][stage];
    const centre=[a.x,a.y,a.z+level],segments=15;
    const rings=[];
    for(let i=0;i<segments;i++){
      const theta=i*2*Math.PI/segments,dx=Math.cos(theta),dy=Math.sin(theta)*.83;
      const at=(r,h)=>[a.x+r*dx,a.y+r*dy,a.z+h];
      const rough=Math.sin(i*4.3),radius=.86+.075*rough;
      rings.push([at(.34+.025*stage,level+.043*rough),at(.59+.04*rough,.205+.085*Math.cos(5*i)+.027*stage*rough),at(radius,.009)]);
      if(i%3!==1||stage>0){
        const r=radius-.055;
        model(i%2?'Rock1':'Rock4',{x:a.x+r*dx,y:a.y+r*dy},a.z,.132+.053*rough,theta);
      }
    }
    for(let i=0;i<segments;i++){
      const [u,v,w]=rings[i],[x,y,z]=rings[(i+1)%segments];
      if(i%4===1)model('Rock4',{x:v[0],y:v[1]},v[2]-.08,.17+.035*Math.sin(i),i);
      const k=.98+.19*Math.cos(i*3.7);
      quad('basalt',centre,u,x,centre,[1.58*k,.89*k,.43*k],.31,.29);
      quad('basalt',u,v,y,x,[1.93*k,1.08*k,.55*k],.38,.44);
      quad('basalt',v,w,z,y,[1.36*k,.73*k,.4*k],.39,.41);
    }
    if(stage&&a.act==='dig')model('Chest_gold',a,a.z,.51,1.3);
  }
  function poolSurface(g,quad,card,t,camera=g.p){
    const {x,y,half:r}=g.pool,z=g.world.floorAt(x,y);
    const corner=(u,v)=>[x+r*u,y+r*v,z+.004];
    const flare=g.emberFlare;
    // Looking away can put the rear camera in the steam even on dry land.
    let lift=0;
    if(flare){
      const range=Math.min(Math.hypot(g.p.x-x,g.p.y-y),Math.hypot(camera.x-x,camera.y-y));
      lift=Math.min(1,Math.max(0,(range-1.5)/1.4));
    }
    // Two independently drifting caustics over the sunken masonry.
    for(const s of [-1,1]){
      const tint=s===1
        ? (flare?[.14,1.65,1.65]:[.1,1.15,1.12])
        : (flare?[.08,.77,1.18]:[.06,.51,.82]);
      quad('caustics',corner(-s,1),corner(s,1),corner(s,-1),corner(-s,-1),
        tint,.82,.82,.09+.08*Math.cos(.61*t+s),.09+.08*Math.sin(.86*t*s));
    }
    for(let i=0;i<8;i++){
      const a=i*2.4,rho=.29+.074*i,drift=.09*Math.sin(i+t);
      const p={x:x+rho*Math.cos(a)+drift,y:y+rho*Math.sin(a)};
      const height=.59+.38*Math.cos(i+.63*t)**2;
      if(lift && (i===0||i===4)){
        const edge=(i===0 ? .7 : -.7)*r;
        p.x+=(x+edge+drift-p.x)*lift;
        p.y+=(y-edge-p.y)*lift;
        card('steam',p,z-.09,height+1.85*lift,.51+drift,[.14,.29+lift,.31+1.45*lift]);
      }else card('steam',p,z-.09,height,.51+drift,[.14,.29,.31]);
      card('aura',p,z-.19,.42,.68,.34);
    }
  }
  function flareField(g,mark,quad,card,t){
    const {x,y,radius}=mark,life=mark.remaining/mark.duration;
    const impact=!!g.flareImpact,heat=impact?life:.38+.62*(1-life);
    const at=(i,r)=>({x:x+r*Math.cos(i*Math.PI/20),y:y+r*Math.sin(i*Math.PI/20)});
    const ground=(p,h)=>point(p,g.world.floorAt(p.x,p.y)+h);
    // Hold the outer line fixed at damage range. A second wave builds
    // towards it as the Lord charges, breaking at cover and the water.
    for(let i=0;i<40;i++){
      for(const edge of [true,false]){
        const r=edge?radius:radius*(impact?life:1-life*.83);
        if(r<.24)continue;
        const inner=r-(edge ? .054:.21),p=at(i+.5,r-.026);
        if(!g.flareContains(p,mark))continue;
        const a=at(i,r),b=at(i+1,r),c=at(i+1,inner),d=at(i,inner);
        if([a,b,c,d].some(q=>g.inPool(q)))continue;
        quad(edge?'plain':'sheen',ground(a,.064),ground(b,.064),ground(c,.064),ground(d,.064),
          edge?[3.6,.45+.51*heat,.07]:[2.1,.38,.035]);
        if(!edge)continue;
        const z=g.world.floorAt(p.x,p.y);
        const height=(impact?2.3:.77)*heat*(.91+.25*Math.cos(t*9+i*7)+.22*Math.sin(i*2.41-t*5));
        card('wildfire',p,z-.07,height+.19,.39,.88+heat);
        if(i%2===0){
          card('glare',p,z-.24,.57,.73,[1.35,.46,.2]);
          card('glare',p,z+.13+((i*.38+t*.86)%1)*height,.13,.047,2.35);
        }
      }
    }
  }
  // Only the perimeter and one travelling arc carry light. Keep the sightline
  // to the boss clear and use the combat test to cut the field off at cover.
  function gazeField(g,cone,quad,card,t){
    const {x,y,yaw,angle,length}=cone;
    const sample=(u,r)=>({x:x+r*Math.sin(yaw+u*angle),y:y-r*Math.cos(yaw+u*angle)});
    const ground=(p,h)=>point(p,g.world.floorAt(p.x,p.y)+h);
    const violet=[1.45,.24,2.9],hue=[.92,.21,6.9];
    const n=Math.ceil(length*2);
    for(const side of [-1,1])for(let i=0;i<n;i++){
      const u=side*.5,r=i*length/n,s=(i+1)*length/n;
      const pt=sample(u*.999,(r+s)/2);
      if(!g.inGaze(pt,cone))continue;
      const a=sample(u,r),b=sample(u,s);
      const inner=d=>sample(u-side*Math.min(.5,.052/((d||1)*angle)),d);
      quad('plain',ground(a,.069),ground(b,.069),ground(inner(s),.069),ground(inner(r),.069),violet);
      quad('shaft',ground(a,.065),ground(b,.065),ground(b,1.13),ground(a,1.13),[.36,.09,.62]);
      const z=g.world.floorAt(pt.x,pt.y);
      card('glare',pt,z-.24,.61,.69,hue);
      card('glare',pt,z+.21+.82*((i*.38197+t*.57)%1),.16,.055,hue);
    }
    for(const r of [length,1+(t*2.75)%3.5]){
      const steps=Math.ceil(r*angle*2);
      for(let i=0;i<steps;i++){
        const u=i/steps-.5,v=(i+1)/steps-.5;
        if(!g.inGaze(sample((u+v)/2,r-.002),cone))continue;
        const edge=r===length,d=edge ? .05 : .19;
        quad(edge?'plain':'sheen',ground(sample(u,r-d),.061),ground(sample(v,r-d),.061),
          ground(sample(v,r),.061),ground(sample(u,r),.061),edge?violet:[.75,.18,1.25]);
      }
    }
  }
  // Returned teeth rest in the dark mouth of the 416 × 379 altar painting.
  // Fill the upper jaw beside its painted fang, then the lower ledge.
  function returnedTeeth(a,count,cs,sn,card){
    for(let i=0;i<count;i++){
      const u=180+20*(i<3?i:i-3),v=i<3?194:267;
      const side=a.h*(u/416-.5),z=a.z-.044+a.h*(1-v/379);
      const at={x:a.x+cs*side,y:a.y+sn*side};
      card('tooth',at,z-.05,.10,.078,1.18,.012);
    }
  }
  // Follow the seven voussoirs of the painted furnace in billboard space.
  // Each strike leaves a spent socket. The room's rune braziers stay separate.
  function altarFires(a,remaining,t,cs,sn,card){
    for(let i=0;i<7;i++){
      const angle=(i-3)*.46,side=.33*Math.sin(angle)-.009;
      const socket={x:a.x+cs*side,y:a.y+sn*side};
      const z=a.z+.565+.282*Math.cos(angle);
      card('riteCoal',socket,z-.056,.112,.112,1,.013);
      if(i>=remaining)continue;
      const heat=Math.sin(t*9+i*2.4)*.08+Math.sin(t*17+i)*.04;
      card('glare',socket,z-.095,.21,.21,[1.24+heat,.77,.34],.021);
      card('wildfire',socket,z-.049,.196+heat*.21,.113,[1.72,1.63,1.37],.026);
      card('tooth',socket,z-.064,.105,.09,1.18,.04);
    }
  }
  // Local wick tips on the 1.9 m stand, relative to its central light.
  // Read the same trail as the candle prompt, without changing the map pin.
  // A charge can only be spent once. Recompute when that destination runs dry.
  const drafts=new WeakMap();
  function candleDraft(g,stand){
    if(g.world.cell(stand.x,stand.y)?.ix!==g.s.ix)return null;
    const spent=g.floor.spentBraziers,old=drafts.get(stand);
    if(old&&old.spent===spent&&(old.ix===null||spent?.[old.ix]!==true))return old.direction;
    const {ix}=g.candleClue();
    let direction=null;
    if(ix===g.s.ix){
      const pair=g.area.props.filter(o=>o.brazier);
      let x=0,y=0;
      for(const fire of pair){x+=fire.x-stand.x;y+=fire.y-stand.y;}
      const length=Math.hypot(x,y);
      if(length)direction=[x/length,y/length];
    }else if(ix!==null){
      const path=MacarWorld.roomRoute(g.rooms,g.s.ix,ix);
      if(path)direction=MacarWorld.axes[g.area.exits.indexOf(path[1])];
    }
    drafts.set(stand,{spent,ix,direction});
    return direction;
  }
  const candleWicks=[[.392,0,-.21],[-.392,0,-.211],[0,.376,-.199],[0,-.376,-.21]];
  // Settle into the companion’s hovering pose before the party takes over.
  function spiritHeight(floor,actor,t,quiet,progress=1){
    const hover=.13+(quiet?0:.064*Math.sin(t*2.38+(actor?.phase||0)));
    if(progress>=1)return floor+hover;
    const rise=progress*progress*(3-2*progress);

    const lift=.04+.22*rise;
    return floor+lift+(hover-lift)*spiritBlend(progress);
  }
  function spiritBlend(progress){
    const settle=Math.max(0,(progress-.6)/.4);
    return settle*settle*(3-2*settle);
  }
  // From the west wall around the nest, then through the north doorway.
  // The escape outlives the last dig target but never a restored game.
  const ogreRoute=[[-3.52,32.05],[-2.98,30.95],[-1.35,29.86],[0,28.45],[0,26.4]];
  function ogreFlight(seconds){
    if(seconds<0||seconds>=4)return null;
    // Segment times follow their lengths so the stride stays nearly constant.
    const times=[0,.68,1.76,2.85,4];
    let i=1;
    while(seconds>times[i])i++;
    const f=(seconds-times[i-1])/(times[i]-times[i-1]);
    const [x,y]=ogreRoute[i-1],[u,v]=ogreRoute[i];
    return {x:x+(u-x)*f,y:y+(v-y)*f};
  }
  // The Device elemental has a mineral drive set between two piston arms.
  // Its wrists part for the bolt and swing across the body for a Sweep.
  function deviceGuard(at,facets,cast,gait,coil,strike,hit,fall,near){
    const rock=[1.39,1.24,1.04],edge=[1.12,1.25,1.32],brass=[1.51,.97,.46];
    const shadow=[.42,.48,.56],light=(1-fall)*(1+(cast?coil:0));
    const ice=[.14,.18+1.68*light,.22+2.54*light];
    const wind=cast?0:coil,swing=cast?0:strike,open=cast?coil+strike:0;
    // At close range pull the fists in as the Sweep winds up, then
    // shorten and lift the crossing stroke. Keep the contact on the knuckles.
    const tuck=Math.min(1,near*2)*Math.min(1,3*(wind+swing));
    const rise=Math.abs(gait)*.38-.06*wind-.035*swing-.04*hit;
    const f=.073*swing-.057*wind-.063*hit;
    const h=.62+rise;
    // The chamfered waist turns inside the wider cuirass.
    facets('basalt',shadow,[[0,0,.25],[0,0,h-.21,.15,.113],[0,f,h,.13,.105],[0,f,h+.1]],8);
    facets('gold',brass,[[0,0,h-.26],[0,0,h-.24,.159,.13],[0,0,h-.201,.16,.13],[0,0,h-.19]],8);
    facets('basalt',rock,[[0,0,h-.215],[0,f,h-.12,.163,.132],
      [0,f,h+.089,.252,.16],[0,f,h+.16,.19,.11],[0,f,h+.19]],8);
    // A dark socket keeps the cyan crystal visible against the brass bezel.
    const hub=f+.153;
    facets('gold',brass,[[0,hub,h-.145],[0,hub,h,.144,.05],[0,hub,h+.145]]);
    facets('basalt',shadow,[[0,hub+.021,h-.113],[0,hub+.021,h,.11,.05],[0,hub+.021,h+.115]]);
    // Cut a cool outer bevel around the brighter inner shard. The centre
    // whitens as the wrists open, then extinguishes with the visor.
    facets('plain',[.06,.12+.48*light,.19+1.01*light],
      [[0,hub+.046,h-.095],[0,hub+.046,h,.078,.048],[0,hub+.046,h+.095]]);
    facets('plain',ice,[[0,hub+.067,h-.074],[0,hub+.067,h,.048,.04],[0,hub+.067,h+.074]]);
    facets('plain',[.11+light,.16+1.85*light,.2+2.6*light],
      [[0,hub+.1,h-.048],[0,hub+.1,h,.018,.012],[0,hub+.1,h+.048]]);
    // Recessed visor under a terraced crown.
    facets('basalt',shadow,[[0,f,h+.102],[0,f,h+.174,.096,.116],[0,f,h+.292,.098,.113],[0,f,h+.33]],6);
    facets('basalt',edge,[[0,f,h+.236],[0,f,h+.253,.135,.163],
      [0,f,h+.316,.108,.118],[0,f-.04,h+.369]],8);
    let contact;
    for(const side of [-1,1]){
      const x=side*.111,step=side*gait,lift=Math.max(0,step);
      const toe=x*(1+fall);
      facets('basalt',rock,[[toe,step+.047,lift],[toe,step+.047,lift+.009,.113,.15],
        [toe,step,lift+.148,.093,.097],[x,step*.5,h-.305,.086,.088],[x,0,h-.146]],6);
      facets('iron',edge,[[toe,step,lift+.082],[toe,step+.021,lift+.122,.107,.106],
        [x,step*.5,h-.329,.087,.092],[x,step*.5,h-.285]],6);
      facets('plain',ice,[[side*.012,f+.125,h+.218],[side*.052,f+.109,h+.233,.034,.018],
        [side*.093,f+.076,h+.246]]);
      facets('gold',brass,[[side*.065,f+.089,h+.121],[side*.106,f+.076,h+.202,.037,.055],
        [side*.113,f+.049,h+.28]]);
      const lead=side===1;
      const shoulder=side*.254,elbow=side*(.315+.049*open+.055*fall);
      const brace=.073*tuck*(lead?1-swing:1);
      const wrist=elbow+side*(.074*open-.073*wind-brace)-(lead ? (.413-.046*tuck)*swing:0);
      const y=f+.094-step+(lead ? (.344-.092*tuck)*swing+(.105-.05*tuck)*wind:-.112*swing);
      const z=h-.292+.287*open+(lead ? .32*wind+(.24+.09*near)*swing:.065*wind);
      facets('basalt',shadow,[[elbow,f,h-.222],[elbow,f,h-.104,.083,.083],
        [shoulder,f,h+.066,.099,.11],[shoulder,f,h+.157]],6);
      facets('basalt',edge,[[shoulder,f,h-.051],[shoulder,f,h+.045,.153,.15],
        [shoulder,f,h+.16,.155,.142],[side*.29,f-.06,h+.262]],6);
      facets('gold',brass,[[shoulder,f,h+.092],[shoulder,f,h+.111,.16,.15],
        [shoulder,f,h+.133,.16,.15],[shoulder,f,h+.153]],6);
      facets('iron',edge,[[elbow,f,h-.206],[elbow,f,h-.122,.071,.073],
        [(elbow+wrist)*.5,(f+y)*.5,Math.min(h-.122,z+.061)-.055,.075,.077],
        [wrist,y,z+.061,.095,.091],[wrist,y,z]],6);
      facets('basalt',rock,[[wrist,y,z-.121],[wrist,y,z-.068,.122,.123],
        [wrist,y,z+.086,.116,.114],[wrist,y,z+.123]],6);
      for(const k of [-1,0,1]){
        const a=wrist+k*.055;
        facets('gold',brass,[[a,y+.082,z-.076],[a,y+.107,z,.036,.035],[a,y+.082,z+.062]]);
      }
      if(lead)contact=at(wrist,y+.142,z);
    }
    const [x,y,z]=cast?at(0,hub+.12,h):contact;
    return {x,y,z};
  }
  // Each row is a horizontal cross-section in fractions
  // of the actor's height: centre (side, forward, up), half width and depth.
  function mineralBody(m,z,yaw,quad,triangle,camera,gait,coil,strike,hit,fall=0){
    const c=Math.cos(yaw),s=Math.sin(yaw),H=m.size;
    // An older cached Stonework can still close a cap with a folded quad.
    const cap=triangle||((key,a,b,tip,tint,u,v)=>quad(key,a,b,tip,tip,tint,u,v));
    // Keep the nearest claws out of the crouching camera. Compress only
    // the near half along the sightline, leaving height and width intact.
    const range=camera?dist(m,camera):Infinity;
    // Let the arms spread to their resting width once below crouch height.
    const squeeze=clamp(1-(range-.14)/(.77*H),0,1)*clamp((1-fall)*5,0,1);
    const nx=squeeze?(camera.x-m.x)/(range||1):0,ny=squeeze?(camera.y-m.y)/(range||1):0;
    function at(x,y,h){
      const dx=H*(c*x+s*y),dy=H*(s*x-c*y);
      const inset=squeeze*Math.max(0,dx*nx+dy*ny);
      return [m.x+dx-inset*nx,m.y+dy-inset*ny,z+H*h*(1-.72*fall)];
    }
    const slate=[.98,1.29,1.54],rim=[1.15,1.26,1.38],dark=[.32,.29,.34];
    const heat=1-fall,fire=[3.5*heat+.18,(1.16+coil)*heat+.09,.12];
    function facets(key,color,rows,n=4){
      const dirs=fighterDirections[n];
      let prev;
      for(const [x,y,h,w=0,d=0] of rows){
        const ring=w?dirs.map(([u,v])=>at(x+w*u,y+d*v,h)):[at(x,y,h)];
        if(prev)for(let i=0;i<n;i++){
          const j=(i+1)%n;
          const k=.91+.29*dirs[i][1]-.16*dirs[i][0];
          const tint=[color[0]*k*(1+hit),color[1]*k*(1-.6*hit),color[2]*k*(1-.6*hit)];
          if(prev.length===1)cap(key,ring[j],ring[i],prev[0],tint,.34,.31);
          else if(ring.length===1)cap(key,prev[i],prev[j],ring[0],tint,.34,.31);
          else quad(key,prev[i],prev[j],ring[j],ring[i],tint,.34,.31);
        }
        prev=ring;
      }
    }
    if(m.key==='earthElemental12'){
      const near=m.attack==='Sweep'&&!m.casting&&!fall?clamp(2-range,0,1.4):0;
      return deviceGuard(at,facets,m.casting,gait,coil,strike,hit,fall,near);
    }
    const f=.13*strike-.09*coil-.07*hit;
    const h=.52-.09*coil-.045*strike+Math.abs(gait)*.36;
    facets('basalt',slate,[[0,0,h-.34],[0,f,h-.17,.29,.26],[0,f,h,.33,.29],
      [0,f,h+.22,.28,.25],[0,f,h+.34]],8);
    // Overlapping dorsal plates, each with a thin molten lower edge.
    for(let i=0;i<3;i++){
      const y=f+.09-i*.14,b=h+.14-i*.038,w=.34-i*.028;
      facets('plain',fire,[[0,y,b-.07],[0,y,b,.98*w,.136],[0,y,b+.03]],8);
      facets('basalt',slate,[[0,y,b-.016],[0,y,b,.99*w,.14],
        [0,y-.025,b+.1,w*.86,.128],[0,y-.16,b+.31]],8);
    }
    const face=f+.24,chin=h-.09-.086*coil+.042*strike;
    facets('basalt',dark,[[0,face,h-.24],[0,face,h,.247,.15],[0,face,h+.17]],8);
    const throat=face+.152;
    facets('plain',[1.7*heat+.12,.23*heat+.05,.04],
      [[0,throat,h-.075-.04*coil],[0,throat,h-.043,.094,.018],[0,throat,h+.014]],6);
    facets('plain',fire,[[0,throat+.018,h-.066-.028*coil],[0,throat+.018,h-.04,.026,.011],[0,throat+.018,h-.013]]);
    facets('iron',rim,[[0,face,chin-.13],[0,face+.04,chin-.04,.245,.17],
      [0,face+.08,chin,.23,.14],[0,face,chin+.01]],8);
    for(const side of [-1,1]){
      for(const front of [-1,1]){
        const step=gait*front*side,lift=Math.max(0,step);
        const x=side*(.31+.11*fall),y=front*.21+step+(front>0?f:0);
        facets('basalt',slate,[[x,y,.035+lift],[x,y,.15+lift,.115,.12],
          [x*1.19,y*.74,h-.08,.1,.115],[side*.21,y*.47,h+.09]],6);
        facets('iron',rim,[[x,y,h-.21],[x*1.17,y*.76,h-.02,.14,.135],
          [x*1.09,y*.52,h+.13,.102,.1],[x*1.21,y*.31,h+.23]],6);
        for(const toe of [-1,1]){
          const a=x+toe*.043;
          facets('iron',rim,[[a+toe*.018,y+.18,lift],[a,y+.055,lift+.067,.063,.116],[a,y,lift+.19]]);
        }
      }
      // The eyes and teeth sit in front of the dark recessed mouth.
      const a=side*.13;
      facets('plain',fire,[[a*.54,face+.157,h+.011],[a,face+.15,h+.057,.051,.043],[a*1.51,face+.121,h+.094]]);
      facets('basalt',slate,[[a*.32,face+.154,h+.051],[a,face+.088,h+.142,.17,.117],
        [a*1.63,face-.088,h+.28]],6);
      for(const i of [1,2,3]){
        const x=side*i*.054,y=face+.192-i*.016;
        facets('iron',[1.58,1.34,.95],[[x,y,chin+.07],[x,y,chin,.042,.045],[x,y,chin-.045]]);
      }
      facets('gold',rim,[[side*.195,face+.18,chin-.04],[side*.208,face+.094,h+.052,.059,.074],
        [side*.26,face-.016,h+.18]]);
    }
    const [x,y,up]=at(0,face+.22,chin);
    return {x,y,z:up};
  }
  function render(g,quiet=false,style="Hybrid"){
    if(source!==g.world){
      // A fresh expedition must establish its own idle or strike layer.
      lastMaulPaint=null;
      source=g.world;renderer.reset();mesh=build(g,true);
    }
    const p=g.p,t=quiet?0:g.time,tm=g.timers;
    const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw);
    const phase=g.pace*Math.PI/1.33;
    const walk=quiet?0:Math.cos(phase*2)*g.bob,sway=quiet?0:Math.sin(phase)*g.bob;
    // Only projection moves. Attacks, interaction range and spell origins
    // remain anchored to the player, including when a wall shortens the boom.
    const Z=g.eyeZ+.04*walk;
    const entrance=g.openingView&&g.s.n===1&&!g.s.combat&&!g.locked?
      clamp(1-g.pace/3,0,1)*Math.max(0,cs):0;
    const rear=entrance*entrance*(3-2*entrance);
    const chase=g.behindMacar?rearView(g,p,rear):null;
    const camera=chase||p;
    // Lower only the initial framing, never the saved aim or combat ray.
    // The first few metres of walking ease the view back to the horizon.
    const openingTilt=.42;
    const opening=g.behindMacar?0:openingTilt*entrance*clamp(1-Math.abs(p.pitch),0,1);
    const pitch=camera.pitch-opening+walk*.004+(quiet?0:tm.hurt*.062);
    const sh=Math.sin(pitch),ch=Math.cos(pitch);
    const aspect=w/h,normalY=Math.min(chase?1.29:1.74,Math.max(.88,aspect*.93));
    // Fit the outer brothers on narrow screens. Ease back with the tilt,
    // keeping horizontal and vertical scale equal in screen pixels.
    const fit=chase?rear:opening/openingTilt;
    const fy=normalY-Math.max(0,normalY-(chase?2:1.2)*aspect)*fit,fx=fy/aspect;
    const eye=[camera.x,camera.y,chase?chase.z:Z],right=[cs,sn,0],forward=[sn*ch,-cs*ch,sh],up=[-sn*sh,cs*sh,ch];
    const seen=sight(g,aspect,fx,camera);
    const roomBatches=mesh.visible?mesh.visible(seen):mesh.batches.filter(b=>seen.has(b.ix)||seen.has(b.other));
    const geo=roomBatches.filter(b=>!b.seal||!g.floor.searched.includes(b.ix));
    geo.sort((a,b)=>(a.ix===g.s.ix?0:1)-(b.ix===g.s.ix?0:1));
    const {quad,triangle,shadedQuad,finish,model}=batches(),lamps=new Float32Array(32);
    const ahead=a=>((a.x-p.x)*sn-(a.y-p.y)*cs);
    const visible=(a,max=32)=>dist(p,a)<max&&ahead(a)>-2-(chase?.distance||0)&&seen.has(source.cell(a.x,a.y)?.ix);
    const lights=mesh.lights.filter(a=>dist(p,a)<31);
    const luminance=lights.map(l=>({l,d:dist(l,p)-clamp(ahead(l)*.47,-1,6)})).sort((a,b)=>a.d-b.d);
    function light(i,o,z,amount){lamps.set([o.x-eye[0],o.y-eye[1],z-eye[2],amount],4*i);}
    for(let i=0;i<Math.min(8,luminance.length);i++){
      const a=luminance[i].l;light(i,a,a.z,a.h*(a.ice?-1:1)*(.94+Math.sin(12*t+a.x*6)*.07));
    }
    const card=billboard.bind(null,quad);
    function billboard(emit,key,o,z,height,width,tone=1,push=0){
      const x=o.x-sn*push,y=o.y+cs*push;
      const a=cs*width*.5,b=sn*width*.5;
      // Shear only the flame tips, keeping all five bases on their wicks.
      const draft=key==='flame'&&(o.name==='Candelabrum_tall'?candleDraft(g,o):o.draft);
      const u=draft?x+draft[0]*height*.62:x,v=draft?y+draft[1]*height*.62:y;
      emit(key,[x-a,y-b,z],[x+a,y+b,z],[u+a,v+b,z+height],[u-a,v-b,z+height],tone);
    }
    function shadow(o,z,r,s){
      const x=o.x,y=o.y;
      quad('shade',[x-r,y+s,z],[x+r,y+s,z],[x+r,y-s,z],[x-r,y-s,z]);
    }
    // Light the rims against the torches without bleaching the sand between them.
    const fleeing=g.goblinKing?.flee;
    if(fleeing||(g.area?.hourglasses&&g.interactionGuarded?.('hourglass')===false)){
      for(const mark of mesh.hourglasses||[]){
        if(!visible(mark,16))continue;
        card('aura',mark,mark.z+.18,.34,.77,fleeing?1.38:.42);
        if(fleeing)card('aura',mark,mark.z-.52,.34,.77,1.38);
      }
    }
    for(const q of mesh.shadows)if(visible(q,19))shadow(q,q.z,q.w*.5,q.h*.5);
    for(const a of lights)if(a.name==='Candelabrum_tall'&&visible(a)){
      const draft=candleDraft(g,a);
      // All five candles share the stand's one light in both renderers.
      const c=Math.cos(a.angle),s=Math.sin(a.angle);
      for(const [u,v,dz] of candleWicks){
        const x=a.x+u*c-v*s,y=a.y+u*s+v*c;
        const h=.21+.014*Math.sin(t*11+x*5+y*3);
        card('flame',{x,y,draft},a.z+dz-.045,h,h*.7,[1.3,1.19,.9]);
      }
    }
    const flameScale=a=>chase&&a.wallTorch?torchScale(ahead(a)+chase.distance):1;
    for(const a of lights)if(visible(a)){
      const scale=flameScale(a);
      if(!scale)continue;
      const size=scale*a.h*(1.04+Math.sin(t*13+a.x)*.058);
      card('flame',a,a.z-size*.52,size,size*.79,a.ice?[.21,1.37,3.8]:[1.36,1.27,1.02]);
      card(a.ice?'aura':'glare',a,a.z-size*1.24,size*2.5,size*2.5,.54,.17*scale);
      // The pair share one charge. Spending it leaves the fire and its light intact.
      if(a.brazier&&g.floor.spentBraziers?.[a.ix]!==true){
        card('focusRune',a,a.z-.42,.42,.33,[.65,.93,1.35],.053);
        card('aura',a,a.z-.45,.37,.27,.27,.081);
      }
    }
    // The light reflected by a level floor lies between the eye and the
    // virtual source below it. Keep each streak wholly within the room.
    const room=g.area;
    for(const a of lights)if(visible(a,12)&&a.h>.46){
      const dx=a.x-eye[0],dy=a.y-eye[1],d=Math.hypot(dx,dy),z=room.z+.021;
      if(d<1.6||a.z<=z||eye[2]<=z)continue;
      const u=(eye[2]-z)/(eye[2]+a.z-2*z),x=eye[0]+dx*u,y=eye[1]+dy*u;
      const length=Math.min(1.66,d*.29,room.size-Math.max(Math.abs(x-room.x),Math.abs(y-room.y))-.15);
      if(length<.38)continue;
      const at=(s,t)=>[x+(dx*t-dy*s)/d,y+(dy*t+dx*s)/d,z];
      const k=a.h*(.85+.08*Math.sin(t*13+a.x));
      const w=.32+length*.19;
      quad('sheen',at(-w,-length),at(w,-length),at(w,length),at(-w,length),
        a.ice?[.018*k,.19*k,.24*k]:[.32*k,.139*k,.042*k]);
    }
    // Slanting light from the high vents in the great halls. Rendering these
    // in world space lets piers, the arch and every actor occlude them.
    for(const ix of seen){
      const hall=source.areas[ix];
      if(hall.trap&&g.floor?.traps?.[ix]&&visible(hall.trap,19)){
        pressurePlate(hall.trap,hall.z,true,shadedQuad);
      }
      if(!hall.hall||dist(p,hall)>13)continue;
      for(const d of hall.ports)for(const side of [-1,1]){
        const lo=offset(hall,d,side*.91,3.48),hi=offset(hall,d,side*3.8,3.48);
        const gain=clamp((dist(p,lo)-1.4)/2,0,1);
        if(!gain||ahead(lo)<-1)continue;
        const corner=(o,h,w)=>point(offset(o,d,w,0),hall.z+h);
        quad('shaft',corner(lo,.01,-1.48),corner(lo,.01,1.48),corner(hi,hall.roof,.86),corner(hi,hall.roof,-.86),
          hall.scene==='forge'?[.38*gain,.16*gain,.04*gain]:[.084*gain,.20*gain,.29*gain]);
        if(!quiet)for(let j=0;j<18;j++){
          const phase=hall.seed*.38+j*4.13+d*3.3+side;
          const u=(phase+30+t*(.018+.00054*j))%1;
          const pt=offset(hall,d,side*(.91+2.89*u)+Math.sin(phase*7+t*.39)*.84,3.48+.28*Math.sin(phase));
          const radius=.021+.032*(.5+.5*Math.sin(phase*3));
          card('aura',pt,hall.z+u*hall.roof,radius,radius,gain*Math.sin(u*Math.PI)*(.88+.67*Math.sin(phase+t)));
        }
      }
    }
    for(const a of mesh.dressing)if(visible(a,24)){
      if(a.art==='rubble'&&g.floor.searched.includes(a.ix))continue;
      // Keep the steel pick at full brightness against dark stone.
      card(a.art,a,a.z-.04,a.h,a.h*1.14);shadow(a,a.z+.027,a.h*.72,a.h*.31);
      // Extend the painted wisp above the pick without lifting the tools off the ground.
      if(a.art==='rubble'&&a.ix===g.s.ix&&!g.s.combat&&source.clear(p,a)){
        card('aura',a,a.z+.86,.38,.12,.44);
      }
    }
    // The Chapel counter window also locks movement, but its extra time
    // must not replay the previous contact's ribbon or sparks. Match the
    // 1.6s opening in Underworld.chapelContact to ordinary .46s recovery.
    function attackEffectRecovery(a){
      return a.chapelDuel===true&&a.counterWindow>0?
        Math.max(0,Math.min(.46,.46-(1.6-a.counterWindow))):a.recovery;
    }
    // A ribbon follows the committed attack angle rather than the camera.
    // Its brightest point crosses the target at the damage frame.
    function swingArc(a,z,spirit=false,paint=card){
      const recovery=attackEffectRecovery(a);
      const life=a.wind?1-a.wind/(a.duration||.58):recovery?1+(.46-recovery)/.46:0;
      if(quiet||life<.68||life>1.64)return;
      const aim=a.aim??a.yaw??0,slam=a.attack==='Slam';
      const u=clamp((life-.68)/.58,0,1),glow=clamp((1.64-life)*2,0,1);
      if(a.recovery&&['parry','ward','block','interrupted'].includes(a.outcome))return;
      for(let j=0;j<12;j++){
        const f=u-j*.035;
        if(f<0)continue;
        const d=aim+(slam ? .49-.20*f:1.98*(f-.52));
        const r=Math.min(1.35,a.size*.7)*(.76+.24*Math.sin(f*Math.PI));
        const at={x:a.x+Math.sin(d)*r,y:a.y-Math.cos(d)*r};
        const h=slam?1.18-1.09*f:.76-.39*f;
        const radius=(.038+.088*(1-j/12))*glow;
        paint(spirit?'aura':'glare',at,z+a.size*h-radius*.5,radius,radius,glow*(1-j/12)*.71);
      }
      if(slam&&life>=1&&a.outcome!=='miss'&&a.outcome!=='dodge'){
        const center={x:a.x+Math.sin(aim)*.84,y:a.y-Math.cos(aim)*.84};
        for(let j=0;j<18;j++){
          const d=j*Math.PI/9,r=.2+1.9*(life-1);
          paint(spirit?'aura':'glare',{x:center.x+Math.sin(d)*r,y:center.y+Math.cos(d)*r},z-.065,.23,.24,.46*glow);
        }
      }
    }
    function soul(a,z,paint=card,phase=a.phase||0,rise=1){
      const k=a.size||a.h;
      // Gather the light at the body until the spirit stands.
      const reach=k*(.2+.8*rise);
      paint('aura',a,z-.19,.44-.06*(1-rise),1.54,.85,.08);
      if(!quiet)for(let i=0;i<8;i++){
        const u=(i*.313+t*.39+phase)%1,d=phase+i*2.4+t*.83;
        const pt={x:a.x+Math.sin(d)*(.62-.21*u),y:a.y+Math.cos(d)*.52};
        const size=.05+.115*Math.sin(Math.PI*u);
        paint('aura',pt,z+reach*u,size*1.42,size,Math.sin(Math.PI*u)*1.66);
      }
      if(!a.casting){swingArc(a,z,true,paint);return;}
      const e=a.enemy,life=a.wind?1-a.wind/a.duration:0;
      if(a.restore&&a.wind){
        paint('aura',a,z+k*.72-.34,.68,.68,.5+life*1.35,.1);
      }else if(a.wind&&(!e||e.hp<=0)){
        // A lost cast fades on the caster, even after reload removes the fallen target.
        paint('aura',a,z+k*.72-.34,.68,.68,.5*(1-life),.1);
      }else if(e){
        const end={x:e.x,y:e.y,z:source.floorAt(e.x,e.y)+e.size*.52};
        const u=clamp((life-.52)/.48,0,1);
        const at={x:a.x+(end.x-a.x)*u,y:a.y+(end.y-a.y)*u};
        const h=z+k*.72+(end.z-z-k*.72)*u;
        paint('aura',at,h-.34,.68,.68,.5+life*1.35,.1);
      }
      if(a.recovery&&a.contact){
        const life=a.recovery/.46;
        if(a.restore){
          paint('aura',a,z-.25,2.6,2.3,life*1.48,.1);
        }else{
          const b=a.contact;
          for(let i=0;i<17;i++){
            const u=i/16;
            const pt={x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u};
            const h=z+k*.72+(b.z-z-k*.72)*u;
            const size=(i===16?1.16:.18)*life;
            paint('aura',pt,h-size/2,size,size,1.42*life);
          }
        }
      }
    }
    const figures=[];
    // Avoid looking through the helmet when backing up against a wall.
    const showHero=!!chase;
    if(showHero){
      figures.push(...root.MacarFigures.hero(g,g.z,quiet,renderer.soft));
      shadow(p,g.z+.022,.50,.39);
    }
    function miniature(m,z,yaw,opacity=1){
      if(style==='Painted'&&!m.spirit&&m.burialYaw==null)return false;
      const figures3D=root.MacarFigures;
      if(!figures3D)return false;
      if(!Object.hasOwn(figures3D.catalog,m.art)&&
        !(style==='Prototype'&&figures3D.prototypeCatalog&&Object.hasOwn(figures3D.prototypeCatalog,m.art)))return false;
      const distance=dist(p,m);
      if(distance>17&&m.burialYaw==null)return false;
      const batch=root.MacarFigures.draw(m,z,g.time,quiet,yaw,renderer.soft||(distance>7.5&&m.fallenAt==null));
      if(m.spirit){
        for(const part of batch)figures.push({key:'soul-'+part.key,data:part.data,opacity});
      }else figures.push(...batch);
      return true;
    }
    // Recruitment replaces the fallen body with its rising spirit. Keep the
    // source record for save recovery and revival placement, not a second mesh.
    for(const body of g.kinRemains||[])if(!g.s.party?.[body.origin]?.up&&visible(body)){
      shadow(body,body.z+.025,.78,.86);
      if(!miniature(body,body.z,body.yaw)){
        pose(body,body.z+.07,0,1,.76,{x:0,y:0},.71,Math.PI/2);
      }
    }
    function prisoner(o,elapsed){
      const z=source.floorAt(o.x,o.y);
      const step=quiet||elapsed==null?0:Math.abs(Math.sin(elapsed*8));
      shadow(o,z+.024,.68,.44);
      card('ogre',o,z-.04+.055*step,2.42,2.14,[1.1,1.04,.96]);
    }
    if(g.s.n===4&&g.ogreEscape!=null){
      const elapsed=g.time-g.ogreEscape,runner=ogreFlight(elapsed);
      if(runner&&visible(runner))prisoner(runner,elapsed);
    }
    for(const a of g.emptyChests||[])if(visible(a,19)){
      // Match the base width and centre of the closed model in mesh units.
      const vault=a.act==='vault',scale=vault?1:2431/2004;
      const shift=vault?0:(39.5-96*scale)/4096;
      const base={x:a.x+shift*Math.cos(1.48),y:a.y+shift*Math.sin(1.48)};
      shadow(a,a.z+.023,.98,.74);
      model('Chest_empty',base,a.z,scale,1.48);
    }
    let seam;
    for(const a of g.items)if(visible(a)){
      if(a.act==='rescue'){
        const cleared=g.floor.rescue||0;
        if(cleared<3&&g.ogreEscape==null){
          const [x,y]=ogreRoute[0];
          prisoner({x,y});
          for(let i=cleared;i<3;i++){
            const rock={x:a.x-(i===1?0:.05),y:a.y+(i-1)*.6};
            const z=source.floorAt(rock.x,rock.y),size=[1.02,1.24,.95][i];
            shadow(rock,z+.023,size*.8,size*.49);
            model('Rock4',rock,z-.014,size,1.37*i+.24,.61,.46);
          }
        }
        continue;
      }
      if(a.dormant){
        // Mark the fallen body from the entrance without revealing the spirit yet.
        const distance=dist(p,a),near=clamp((6-distance)/3.3,0,1);
        // Clear the rubble along the same bearing that Use tests. Limit
        // the offset at close range so the light stays beside the dwarf.
        const scale=Math.min(.35,.75/Math.max(distance,.01));
        const edge=Number.isFinite(a.burialYaw)?
          {x:a.x+(p.x-a.x)*scale,y:a.y+(p.y-a.y)*scale}:a;
        const pulse=quiet?0:Math.sin(t*2.6);
        card('aura',edge,a.z+.035,.24,.86,.35+.18*near);
        card('aura',edge,a.z+.14,.15,.22,.8+.4*near+.12*pulse);
        continue;
      }
      const k=a.h;
      if(['pixie','cutWeb','ore','mined'].includes(a.act)){
        const at=(u,z,depth)=>point(offset(a,a.d,u,-depth),a.z+z);
        if(a.act==='pixie'||a.act==='cutWeb')webSite(a,quad,at,t,quiet?0:tm.pixie);
        else{
          // Hit the upper blue deposit above the landscape action bar.
          const impact=aspect>1&&!showHero?[-.18,1.36]:[0,.92];
          oreSeam(a,quad,at,t,quiet?0:tm.ore,impact);
          // Older cached simulations cannot carry the correction into a windup.
          if(a.spent&&!showHero&&!quiet&&typeof g.interruptedOre==='boolean'&&
              (tm.dig&&tm.ore||tm.swing&&g.interruptedOre))seam=at(...impact,.46);
        }
      }else if(a.act==='dig'||a.act==='dug'){
        shadow(a,a.z+.018,1.09,.91);
        digSite(a,quad,model);
        if(a.act==='dug')continue;
        const glint=(a.stage ? .28:.78)+.16*Math.sin(t*3.2);
        card('glare',a,a.z+.26,.52,.66,glint);
      }else if(a.act==='panel'){
        const A=g.world.areas[a.ix],at=(u,z)=>point(offset(A,a.d,u,A.size-.016),z+a.z);
        quad('lion',at(-1.21,0),at(1.21,0),at(1.21,3.055),at(-1.21,3.055));
        card('aura',a,a.z+1.79,1.43,1.43,.93,.03);
      }else if(a.act==='eggs'||a.act==='emptyNest'){
        const at=(u,z,depth)=>point(offset(a,0,u,-depth),a.z+z);
        goldenNest(a,quad,shadedQuad,at,quiet?0:t);
      }else if(a.art==='chest'){
        shadow(a,a.z+.023,.98,.74);
        model(a.act==='vault'?'Chest_gold':'Chest',a,a.z,1,1.48);
        card('glare',a,a.z+.24,1.33,1.49,.51,-.06);
      }else if(a.act==='crown'||a.act==='tooth'||a.act==='bronze'||a.act==='emptyAltar'){
        // Keep the jaws in place when the crown gives way to the tooth.
        const crowned=a.act==='crown',bronze=a.act==='bronze';
        const height=crowned?1.28:k,scale=height/1.28;
        const size=(crowned?.83:.31)*scale,base=a.z+(crowned?.87:.26)*scale;
        shadow(a,a.z+.025,.95*scale,.41*scale);
        card('altar',a,a.z-.044,height,height,a.spent?[.66,.68,.72]:1.04);
        if(a.spent)continue;
        // The trade tooth catches copper light without the cursed relic's pulse.
        const glow=bronze?.32:quiet?.65:.65+.13*Math.sin(t*3);
        card('glare',a,base-size*.25,size*1.5,size*1.5,glow,.012);
        card(crowned?'crown':'tooth',a,base,size,size,bronze?[1.25,.76,.43]:1.18,.024);
      }else if(a.act==='hammer'){
        // The lair can be visible before the party steps inside.
        const guarded=g.interactionGuarded(a.act,a.ix);
        const across=u=>({x:a.x+cs*k*u,y:a.y+sn*k*u});
        shadow(a,a.z+.025,k*.59,k*.23);
        shadow(across(-.30),a.z+.027,k*.14,k*.12);
        card(a.art,a,a.z-.044,k,k,guarded?[.74,.78,.86]:1.08);
        if(!guarded)card('glare',across(.21),a.z+k*.51,k*.30,k*.30,.62,.012);
      }else if(a.act==='anvil'){
        const guarded=g.interactionGuarded(a.act,a.ix);
        // The foot is 20 rows above the bottom of the 200 × 193 painting.
        const base=a.z-k*20/193;
        shadow(a,a.z+.025,k*.74,k*.32);
        card(a.art,a,base,k,k,guarded?[.78,.8,.86]:1.04);
        if(!guarded){
          // The two turquoise stones share a vertical axis at column 92.
          const gem={x:a.x-cs*k*.04,y:a.y-sn*k*.04};
          const shine=quiet?1:1+.12*Math.sin(t*2);
          for(const [row,size] of [[102,.31],[53,.21]]){
            card('glare',gem,base+k*(row/193-size/2),k*size,k*size,[.52,1.26*shine,1.6*shine],.012);
          }
        }
      }else if(a.act==='trap'){
        pressurePlate(a,a.z,false,shadedQuad);
      }else{
        const unit=a.spirit?1+.031*Math.sin(t*2):1;
        const float=a.spirit ? .12+Math.sin(t*2)*.052:0;
        if(a.spirit){
          soul(a,a.z+float);
          card('aura',a,a.z-.36,2.86,2.8,.94,-.025);card('aura',a,a.z-.16,.5,1.8,1.42);
          if(dist(a,p)<13)light(7,a,a.z+.83,-1.23);
        }
        if(a.act==='door')card('attack',a,a.z-.3,3.2,3.4,.91,-.03);
        shadow(a,a.z+.025,k*.74,k*.32);
        if(a.spirit&&miniature(a,a.z+float,Math.atan2(p.x-a.x,a.y-p.y)))continue;
        card(a.spirit?'soul-'+a.art:a.art,a,a.z+float-.044,k*unit,k*unit,a.spirit?[1,1.1,1.2]:1.04);
        if(a.act==='door'){
          const ready=a.ix===g.s.ix&&!g.interactionGuarded('door',a.ix)&&g.nearby()===a;
          rubySetting(a,cs,sn,ready,quiet?0:t,{triangle,card});
        }
        if(a.act==='return')returnCrest(a,cs,sn,{quad,triangle,card});
        if(a.act==='stair'&&!g.stair)stairLock(a,cs,sn,{quad,triangle,shadedQuad});
        if(a.act==='ritual')returnedTeeth(a,g.altarTeeth,cs,sn,card);
        if(a.act==='smash')altarFires(a,g.altarTeeth,t,cs,sn,card);
      }
    }
    // Share the party's final lighting and near fade with the last rise frame.
    function spirit(a,actor,floor,progress=1){
      const rise=progress*progress*(3-2*progress);
      const blend=spiritBlend(progress);
      // The guide light depends on distance alone, even during combat.
      const distance=dist(p,a),nearFade=spiritFade(distance,.6);
      const side=(a.x-p.x)*cs+(a.y-p.y)*sn;
      let target=actor?nearFade:0;
      if(actor&&g.s.combat){
        target=companionOpacity(ahead(a),side,g,actor,nearFade,spiritFade(distance,.8));
      }
      const opacity=1-blend+target*blend;
      if(opacity<=0)return;
      const z=spiritHeight(floor,actor,t,quiet,progress);
      // Isolate dimmed cards so room lighting and enemy effects stay at full strength.
      const layer=opacity<1?batches():null,paint=layer?billboard.bind(null,layer.quad):card;
      soul(a,z,paint,actor?.phase,rise);
      const mix=(from,to)=>from*(1-blend)+to*blend;
      paint('aura',a,mix(z-.2,floor-.18),mix(.6+rise*2,2),mix(1.3+rise,1.9),mix(.55+.3*rise,.69),-.28*blend);
      if(!miniature(a,z,a.yaw,opacity)){
        if(progress<1)pose({...a,art:'soul-'+a.art},z,0,1,.76,{x:0,y:0},[.84,1.1,1.2],(1-rise)*Math.PI/2);
        else paint('soul-'+a.art,a,z,a.size,a.size,[1,1.1,1.19]);
      }
      if(layer)for(const part of layer.finish())figures.push({...part,opacity});
      if(!lamps[31]&&(blend<1||actor===g.scout)){
        light(7,a,mix(z+.65,floor+.70),mix(-.85,actor===g.scout?-.56*nearFade:0));
      }
    }
    for(const ghost of g.revivals||[])if(visible(ghost)){
      const progress=quiet?1:clamp((g.time-ghost.risingAt)/ghost.riseDuration,0,1);
      spirit(ghost,g.company.find(a=>a.art===ghost.art),ghost.z,progress);
    }
    for(const scout of g.company){
      if(g.revivals?.some(a=>a.art===scout.art))continue;
      if(!visible(scout,8)||ahead(scout)<-.8)continue;
      spirit(scout,scout,source.floorAt(scout.x,scout.y));
    }
    // The ground warning can fall below the viewport at bite range.
    // Keep the two amber glints attached to the hooks even in reduced motion.
    function fangLight(at,size,charge){
      const r=size*.053;
      card('glare',at,at.z-r,r*2,r*2,.92+.9*charge,.045);
      card('glare',at,at.z-r*.51,r*1.02,r*.29,[1.6,2,4],.048);
    }
    // Articulated billboard poses: grounded feet, directional recoil and floor-space deaths.
    let dragonJaw;
    function pose(m,z,lean,stretch,width,shift,tone,fall=0,wind=0){
      // Keep tall rulers' faces and staff tips in frame during close swings.
      const king=m.art==='undying',matron=m.key==='drowMatron',dragon=m.art==='dragon',eye=m.art==='eye';
      const chief=m.key==='orcChief',goblin=m.art==='goblinKing',ember=m.art==='ember';
      // The Lord can meet Macar right at the water's edge. Ease into
      // the low stance all the way down to body contact, even mid-flare.
      const ruler=king||matron||dragon||eye||chief||goblin||ember||m.key==='firegiant';
      const close=ruler?clamp((4.9-dist(m,p))/(ember?4.5:3.1),0,1):0;
      const brace=close*close*(3-2*close)*Math.max(0,1-fall/.9);
      const crouch=ember ? .425 : king ? .24 : .31;
      const size=m.size*(1-crouch*brace),stride=1-.78*brace;
      if(matron&&m.hp>0&&m.fallenAt==null&&
          (g.galleryStrike||(!g.floor.gallerySpent&&m.hp<m.max*root.L5.MATRON.levitateBelowHpFraction))){
        card('aura',m,z+.017,.45,size*.64,.94,-.08);
        z+=(.35+.045*Math.sin(t*4))*(1-.56*brace);
      }
      if(eye&&m.fallenAt==null)z+=.105+.052*Math.sin(t*2.65);
      const x=m.x+shift.x*stride,y=m.y+shift.y*stride;
      lean*=1-.69*brace;
      width=1+(width-1)*(1-.78*brace);
      stretch=1+(stretch-1)*(1-(ember ? .94 : .65)*brace);
      const a=Math.cos(m.fallDir??p.yaw)*size*width*.5,b=Math.sin(m.fallDir??p.yaw)*size*width*.5;
      const dx=Math.sin(m.fallDir??m.aim??0),dy=-Math.cos(m.fallDir??m.aim??0);
      const lift=Math.cos(fall)*size*stretch,reach=Math.sin(fall)*size*stretch;
      const tx=x+cs*lean*size+dx*reach,ty=y+sn*lean*size+dy*reach;
      quad(m.art,[x-a,y-b,z],[x+a,y+b,z],[tx+a,ty+b,z+lift],[tx-a,ty-b,z+lift],tone);
      // Painted sockets, hands and jaws follow shear, recoil and scaling.
      function anchor(u,v,w,h){
        const side=2*u/w-1,up=1-v/h;
        return {x:x+(tx-x)*up+a*side,y:y+(ty-y)*up+b*side,z:z+lift*up};
      }
      if(m.fallenAt==null){
        if(m.key==='firegiant'){
          // The crest and sword guard follow the painted giant's close stance.
          if(m.stagger){
            const crest=anchor(226,24,423,466);
            card('glare',crest,crest.z-.135,.27,.8,.77,.05);
          }
          if(m.recovery&&!m.casting)return anchor(140,244,423,466);
        }
        if(m.key==='beetle'&&m.art==='beetle'&&m.attack==='Pounce'&&m.wind>0&&!m.casting){
          // The action bar can cover the floor cue. Light the two upper
          // glands on the 363 × 353 painting, following the shell's lean.
          const r=size*.105,heat=quiet?1:.58+.42*wind;
          for(const [x,y] of [[121,60],[237,61]]){
            const at=anchor(x,y,363,353);
            card('glare',at,at.z-r,r*2,r*2,[2,2.4*heat,4*heat],.022);
            card('glare',at,at.z-r*.32,r*.64,r*2.8,[2,4*heat,13*heat],.025);
          }
        }
        if(m.key==='phasespider'&&m.art==='amethyst'&&m.attack==='Pounce'&&m.wind>0&&!m.casting){
          // The leg crystals stay above the action bar when the fangs dip behind it.
          const r=size*.078,charge=quiet?1:.65+.35*wind;
          for(const [u,v] of [[118,195],[329,198]]){
            const at=anchor(u,v,442,444);
            card('glare',at,at.z-r,2*r,2*r,[.45,2*charge,7*charge],.022);
            card('glare',at,at.z-r*.24,r*.48,r*2.6,[1.9,4*charge,12*charge],.025);
          }
        }
        if(m.key==='spiderQueen'&&m.wind&&!m.casting){
          for(const u of [.48,.59])fangLight(anchor(u,.61,1,1),size,wind);
        }
        if(ember){
          // Keep the warning in the open palms of the 412 × 401 painting.
          const hand=anchor(57,190,412,401);
          if(m.flare){
            const glow=1-m.flare.remaining/m.flare.duration;
            for(const palm of [hand,anchor(367,207,412,401)]){
              const r=size*(.15+.06*glow);
              card('glare',palm,palm.z-r,r*2,r*2,.56+.94*glow,.024);
            }
          }else if(m.wind&&m.casting)return hand;
        }
        if(goblin){
          if(m.flee){
            // The crown flares as his nerve breaks. Sparks peel away from
            // each point while the centre of his face remains unobstructed.
            const panic=quiet ? .5 : clamp(1-m.flee.delay/.55,0,1);
            for(const [u,v] of [[164,24],[201,11],[240,22]]){
              const jewel=anchor(u,v,420,420),w=size*(.08+.095*(1-panic));
              card('glare',jewel,jewel.z-w*.5,w,w,1.65,.035);
              if(!quiet&&panic<1){
                const r=size*.022*(1-panic);
                const pt={x:jewel.x+cs*(u-201)*panic*.004,y:jewel.y+sn*(u-201)*panic*.004};
                card('glare',pt,jewel.z+.37*panic,r*2,r,2,.041);
              }
            }
          }else if(m.wind&&m.casting)return anchor(365,49,420,420);
        }
        if(chief&&m.roar>0)warCry(anchor(240,92,436,392),size,m.roar);
        if(m.blessed>0){
          const jewel=chief?anchor(251,187,436,392):m.key==='orcGuard'?anchor(325,192,418,387):
            m.key==='orcShaman'?anchor(213,197,363,355):anchor(1,1,2,2);
          blessing(jewel,size,m.blessed);
        }
        if(m.key==='orcShaman'){
          const hand=anchor(60,74,363,355);
          if(m.blessCast>0){
            const charge=quiet?.6:clamp(1-m.blessCast,0,1);
            const radius=size*(.27-.126*charge);
            card('blessing',hand,hand.z-radius,2*radius,2*radius,1.3,.025);
            card('glare',hand,hand.z-size*.19,size*.38,size*.38,.65+.69*charge,.024);
            for(const u of [276,303]){
              const socket=anchor(u,22,363,355);
              card('glare',socket,socket.z-size*.043,size*.086,size*.086,1.9,.017);
            }
          }
          if(m.wind&&m.casting)return hand;
        }
      }
      if(eye&&m.fallenAt==null){
        const pin=(u,v)=>anchor(u,v,423,401);
        const gaze=g.eyeGaze;
        if(gaze&&!gaze.open){
          const corner=(u,v)=>{
            const q=pin(u,v);
            return [q.x-sn*.011,q.y+cs*.011,q.z];
          };
          quad('shutter',corner(144,238),corner(298,238),corner(298,145),corner(144,145),1.05);
        }else{
          const iris=pin(220,192),glint=pin(207,167);
          if(gaze){
            const gain=g.suppressed?1:.47;
            for(const i of [-1,1]){
              const spot=pin(220+i*29,192);
              card('glare',spot,spot.z-size*.091,size*.182,size*.16,[.55*gain,.16,3.8*gain],.025);
            }
            light(5,iris,iris.z,-.53*gain);
          }
          card('glare',glint,glint.z-size*.021,size*.042,size*.042,[1.2,2.9,9],.024);
        }
        if(m.wind&&m.casting)return pin(225,103);
      }
      if(dragon&&m.fallenAt==null){
        // Open lower jaw of the 412 × 387 dragon painting.
        dragonJaw=anchor(245,128,412,387);
        if(m.wind&&m.casting)return dragonJaw;
      }
      if((king||m.art==='matron')&&m.fallenAt==null){
        if(matron&&g.galleryStrike){
          const gem=anchor(89,52,420,450);
          card('glare',gem,gem.z-size*.16,size*.32,size*.32,1.95,.08);
        }
        if(king&&m.runeGuard>0){
          const gem=anchor(432,52,507,411);
          card('glare',gem,gem.z-size*.145,size*.29,size*.29,1.55,.08);
        }
        if(m.wind&&m.casting)return king?anchor(176,185,507,411):anchor(319,212,420,450);
      }
      // Keep generic spells on the moving portrait, clear of its face and
      // slightly forward of the cutout to avoid coplanar depth artifacts.
      if(m.fallenAt==null&&m.wind&&m.casting)return anchor(1,1,2,2);
    }
    function flightTrail(m){
      // Short, paired gold chevrons point to the actual escape destination.
      const target=g.flightWaypoint(m),dx=target.x-m.x,dy=target.y-m.y,d=Math.hypot(dx,dy);
      if(d<.7)return;
      const at=(u,v)=>{
        const x=m.x+(u*dx-v*dy)/d,y=m.y+(u*dy+v*dx)/d;
        return [x,y,source.floorAt(x,y)+.076];
      };
      const phase=quiet ? 0 : (t*1.85)%1;
      for(let i=0;i<9;i++){
        const u=(i+phase)*.94+.45;
        if(u>d)break;
        const [x,y,h]=at(u,0);
        const gain=.77+.23*Math.sin(3*i-t*8);
        for(const v of [-.25,.25]){
          quad('plain',at(u-.073,0),at(u-.26,v),at(u-.19,v),at(u,0),[1.84*gain,1.03*gain,.14]);
        }
        card('glare',{x,y},h-.21,.48,.58,.6*gain);
      }
    }
    function warCry(mouth,size,remaining){
      const phase=quiet?.5:clamp(1-remaining/.8,0,1);
      const radius=size*(.145+.22*phase);
      card('battleCry',mouth,mouth.z-radius*.71,radius*1.42,radius*2,1.48-.74*phase,.02);
    }
    function blessing(jewel,size,remaining){
      const gain=quiet?1:Math.min(1,remaining*2)*(.91+.09*Math.cos(5*t));
      card('glare',jewel,jewel.z-size*.14,size*.28,size*.28,.61*gain,.023);
      card('blessing',jewel,jewel.z-size*.091,size*.182,size*.182,gain,.025);
    }
    // Animated animal meshes share lighting and depth with the room.
    const animalBatches=[];
    function animal(m,z){
      // Legacy remains may lack a usable key. Keep the ordinary art fallback.
      if(style==='Painted'||typeof m.key!=='string'||!Object.hasOwn(root.MacarCreatures.clips,m.key))return false;
      const bearing=Math.atan2(p.x-m.x,m.y-p.y);
      const batch=root.MacarCreatures.draw(m,z,g.time,quiet,m.yaw??bearing,dist(m,p),bearing);
      animalBatches.push(batch);
      return batch;
    }
    const rigged=m=>style!=='Painted'&&m.art==='skeleton'||style==='Prototype'&&
      ['ogre','guard','sergeant','warlord','chieftain','kobold','goblinKing','goblin','orc','duergar','giant'].includes(m.art);
    // Procedural fighter footsteps follow resolved travel rather than a free-running clock.
    function fighterGait(m,quiet,direction=m.moveForward??1){
      if(quiet||!m.walking||!direction)return 0;
      return Math.sin((m.travelled||0)*6.2)*.075*direction;
    }
    function fighter(m,z,fall=0,wind=0,strike=0,hit=0,gait=0,lateral=0,quiet=false){
      // Project the three supporting points of the collapsed humanoid mesh.
      // Normalized (forward, height) pairs follow the boot sole, toe cap and
      // outer elbow ring. Round the elbow outwards to avoid floor clipping.
      function humanoidSupport(sin,cos){
        const sole=.082*sin-.010*cos;
        const toe=.100*sin-.0325*cos;
        const elbow=.157*sin-.635*cos;
        return Math.max(sole,toe,elbow);
      }
      // A frontal kill sends the fall vector away from the player.
      // Keep the skeleton's facing through the fall, including after reload.
      const skeletonFacing=m.art==='skeleton'&&Number.isFinite(m.yaw);
      const H=m.size*.88, a=skeletonFacing?m.yaw:
        m.fallDir??m.yaw??Math.atan2(p.x-m.x,-(p.y-m.y));
      const yawSin=Math.sin(a),yawCos=Math.cos(a);
      const backward=skeletonFacing&&fall>0&&m.fallDir!=null&&Math.cos(m.fallDir-a)<0;
      const fallSin=backward?-Math.sin(fall):Math.sin(fall),fallCos=Math.cos(fall);
      // The skeleton's boot, toe and forward hand form its support hull.
      // Use the same mesh density as part() and round outward. A constant
      // lift leaves the bones hovering as the body rotates onto the floor.
      function skeletonSupport(sin,cos){
        if(sin<0){
          // The rear hull rolls from the sole and heel to the shin,
          // pelvis and skull. The two mesh densities sample different rings.
          const soft=renderer.soft;
          return Math.max(.02088*sin-(soft?.011:.01515)*cos,-(soft?.02495:.02723)*cos,
            -(soft?.01410:.01221)*sin-(soft?.04441:.04356)*cos,
            soft?-.01933*sin-.08293*cos:-Infinity,
            -.056*sin-.45*cos,-(soft?.096:.08314)*sin-.89134*cos);
        }
        const sole=.09512*sin-(renderer.soft?.011:.01515)*cos;
        const toe=.116*sin-(renderer.soft?.02495:.02723)*cos;
        const hand=(renderer.soft?.170:.16518)*sin-.44936*cos;
        return Math.max(sole,toe,hand);
      }
      const support=m.art==='skeleton'?
        (m.fallenAt!=null||fall>0?skeletonSupport(fallSin,fallCos):0):
        (m.fallenAt!=null?humanoidSupport(fallSin,fallCos):.19*fallSin);
      const N=m.art==='skeleton'?(renderer.soft?4:6):(renderer.soft?6:8);
      const directions=fighterDirections[N];
      const giant=m.art==='giant';
      const skin=m.art==='skeleton'?[.55,.49,.42]:m.art==='duergar'?[.51,.38,.31]:giant?[.76,.35,.21]:
        m.art==='kobold'?[.405,.187,.12]:m.art==='chieftain'?[.305,.132,.088]:[.36,.49,.24];
      const metal=giant?[.69,.48,.32]:[.83,.76,.64], leather=[.55,.34,.21];
      function project(x,y,h){
        const d=y*fallCos+h*fallSin;
        return [m.x+H*(yawCos*x+yawSin*d),m.y+H*(yawSin*x-yawCos*d),z+H*(h*fallCos-y*fallSin+support)];
      }
      const at=v=>project(v[0],v[1],v[2]);
      const stations=[0,.18,.82,1];
      const tint=color=>hit?color.map((c,i)=>c*(i===0?1+.6*hit:1-.48*hit)):color;
      // The bone facets retain their relative tones during recoil.
      const boneShades=m.art==='skeleton'?directions.map(([c,s])=>tint(skin.map(v=>v*(.85+.24*c-.16*s)))):null;
      function part(A,B,rx,ry,key,col,kingHead=false){
        const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2];
        const len=Math.hypot(dx,dy,dz)||1,nx=dx/len,ny=dy/len,nz=dz/len;
        // Scalar cross products avoid temporary vectors for every mesh segment.
        const ry0=Math.abs(nz)>.9?1:0,rz0=1-ry0;
        const ux0=ny*rz0-nz*ry0,uy0=nz*0-nx*rz0,uz0=nx*ry0-ny*0;
        const l=Math.hypot(ux0,uy0,uz0)||1,ux=ux0/l,uy=uy0/l,uz=uz0/l;
        const vx=ny*uz-nz*uy,vy=nz*ux-nx*uz,vz=nx*uy-ny*ux;
        const tone=tint(col);
        // All four rings share a radial offset at each angle. Project directly
        // into world space without allocating an intermediate vector per point.
        const rings=[[],[],[],[]];
        const facets=(kingHead||giant)&&col===skin?[]:null;
        for(let i=0;i<N;i++){
          const [cos,sin]=directions[i];
          const x=ux*rx*cos+vx*ry*sin;
          const y=uy*rx*cos+vy*ry*sin;
          const h=uz*rx*cos+vz*ry*sin;
          if(facets)facets.push(tone.map(c=>c*(.85+(.19*h+.13*y-.12*x)/rx)));
          for(let j=0;j<4;j++){
            const t=stations[j],r=j===0||j===3?.55:1;
            rings[j][i]=project(A[0]+dx*t+r*x,A[1]+dy*t+r*y,A[2]+dz*t+r*h);
          }
        }
        const start=at(A),end=at(B),shading=facets||(col===skin&&boneShades);
        // Polish opposite bevels of the skeleton blade. Leave the flats
        // textured so the edge stays legible against fire and dark stone.
        const edge=m.art==='skeleton'&&key==='iron'?tint([.72,.93,1.17]):null;
        for(let i=0;i<N;i++){
          const k=(i+1)%N;
          const polished=edge&&(i===0||i===N/2);
          const color=polished?edge:shading?shading[i]:tone;
          for(let j=0;j<3;j++)quad(polished?'honedSteel':key,rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i],color);
          // Pack pairs of cap triangles into quads on the king's head
          // and helmet underside. Keep both ends sealed during collapse.
          if(kingHead){
            if(i%2&&i<N-1){
              const [base,,,top]=rings;
              quad(key,base[0],base[i+2],base[i+1],base[i],tone);
              if(col===skin)quad(key,top[0],top[i],top[i+1],top[i+2],tone);
            }
            if(col===skin)continue;
          }else quad(key,start,rings[0][k],rings[0][i],start,tone);
          quad(key,end,rings[3][i],rings[3][k],end,tone);
        }
      }
      const hip=[0,0,.45], chest=[0,-.10*wind+.14*strike-(quiet?0:.10*hit),.73], neck=[0,chest[1],.883];
      // Recover the stride phase from resolved travel, independent of steering.
      const phase=gait*(m.moveForward??1)+lateral*(m.moveSide??0);
      const liftPhase=Math.sign(phase)*Math.min(.075,Math.hypot(gait,lateral));
      if(m.art==='skeleton'){
        const bone=(a,b,r,w=r)=>part(a,b,r,w,'bone',skin);
        // The jaw opens through the strike rather than snapping shut at contact.
        // Read the committed motion, never the player's input. Both mesh
        // densities and reduced motion retain the same distinct silhouettes.
        const duel=m.chapelDuel===true&&m.hp>0&&m.fallenAt==null&&!fall;
        const heavy=duel&&m.wind>0&&m.attack==='Slam';
        const sweep=duel&&m.wind>0&&m.attack==='Sweep';
        const exposed=duel&&m.counterWindow>0;
        const guard=duel&&m.skeletonGuard&&!heavy&&!sweep&&!exposed;
        // Blend back onto the original contact pose at the end of the cut.
        const weight=duel&&(heavy||sweep||guard||exposed)?Math.max(0,1-strike):0;
        const y=chest[1],jaw=.844-.026*wind-.038*strike;
        let weaponContact;
        bone([0,0,.43],chest,.029);
        bone(chest,neck,.029);
        bone([-.115,0,.45],[.115,0,.45],.056,.049);
        bone([0,y+.073,.742],[0,y*.6+.088,.623],.019,.012);
        for(const side of [-1,1]){
          bone([0,y+.073,.74],[side*.166,y,.749],.019);
          const step=side*gait,sideStep=side*lateral;
          const footLift=Math.max(0,side*liftPhase)*.56;
          const knee=[side*.09+sideStep*.32,.035+step*.5,.245+footLift*.5];
          const foot=[side*.105+sideStep*.65,step,.042+footLift];
          bone([side*.09,0,.45],knee,.033);
          bone(knee,foot,.026);
          bone(foot,[foot[0],step+.116,foot[2]],.045,.031);
          const arm=side===1,raise=arm?wind:.24*wind;
          const elbow=[side*(.23+.06*raise),y-.12*raise-step,.567+.25*raise+.095*strike];
          const hand=[side*.21-(arm?.28*strike:0),y+.134+.15*raise+(arm?.255:.04)*strike-step,.44+.49*raise+(arm?.30:.215)*strike];
          if(weight){
            // Overhead chop, lateral cut, crossed guard, or low open sword.
            const bend=heavy?[.30,-.025,.903]:sweep?[.34,-.083,.718]:
              guard?[.24,.084,.591]:[.297,.056,.564];
            const grip=heavy?[.145,.097,1.026]:sweep?[.451,.085,.688]:
              guard?[.13,.246,.615]:[.375,.175,.419];
            const aimElbow=arm?bend:exposed?[-.305,.028,.59]:[-.26,.083,.615];
            const aimHand=arm?grip:exposed?[-.391,.066,.434]:[-.157,.237,.757];
            for(let i=0;i<3;i++){
              const origin=i===1?y:0;
              elbow[i]+=(origin+aimElbow[i]-elbow[i])*weight;
              hand[i]+=(origin+aimHand[i]-hand[i])*weight;
            }
          }
          bone([side*.16,y,.74],elbow,.027);
          bone(elbow,hand,.022);
          bone(hand,[hand[0],hand[1],hand[2]+.052],.036);
          if(arm){
            // Fold the blade toward the fallen body so it cannot pierce the floor.
            const angle=(.32-1.12*raise+1.10*strike)*fallCos;
            const tilt=weight*(heavy?.08:sweep?1.17:guard?-.94:1.93);
            const pitch=angle+weight*((heavy?-.62:sweep?.31:guard?.14:.53)-angle);
            const sin=Math.sin(tilt),cos=Math.cos(tilt),forward=Math.sin(pitch),up=Math.cos(pitch);
            const tip=[hand[0]+.43*sin,hand[1]+.43*cos*forward,hand[2]+.43*cos*up];
            part(hand,tip,.032,.014,'iron',metal);
            // Use the striking section of the blade, as for textured rigs.
            const [x,y,z]=at(hand.map((v,i)=>v*.43+tip[i]*.57));
            weaponContact={x,y,z};
            const quillon=d=>[hand[0]+d*cos,hand[1]-d*sin*forward,hand[2]-d*sin*up];
            part(quillon(-.085),quillon(.085),.021,.021,'gold',metal);
          }
        }
        // Sweep a bevelled strip from the spine around each side. Shared
        // rings keep the rib continuous without caps at every bend.
        const ribTones=directions.map(([c,s])=>tint(skin.map(v=>v*(.86+.31*c+.18*s))));
        const widths=[.105,.132,.144,.141,.126];
        for(const side of [-1,1]){
          for(let i=0;i<widths.length;i++){
            const w=widths[i],h=.722-i*.036;
            // Lower ribs turn up and stop short of the sternum.
            const end=i<3?.009:i===3?.043:.073;
            let last;
            function ring(x,depth,height,nx,ny,close=false){
              const center=y*(height-.45)/.28+depth;
              const next=[];
              for(let j=0;j<N;j++){
                const [c,s]=directions[j];
                next.push(project(side*(x+nx*s*.009),center+ny*s*.009,height+c*.012));
              }
              if(last)for(let j=0;j<N;j++){
                const k=(j+1)%N;
                quad('bone',last[j],last[k],next[k],next[j],ribTones[j]);
              }
              if(close){
                const cap=project(side*x,center,height);
                for(let j=0;j<N;j++)quad('bone',cap,next[j],next[(j+1)%N],cap,ribTones[j]);
              }
              last=next;
            }
            ring(0,-.008,h,0,-1);
            ring(w*.68,.002,h-.009,.5,-.85);
            ring(w,.038,h-.025,1,0);
            ring(w*.89,.074,h-.036,.7,.7);
            ring((w+end)*.5,.095,h-.031,.25,1);
            ring(end,i<3?.082:.09,h-.016,0,1,true);
          }
        }
        skull(y,jaw);
        return weaponContact;
      }
      function skull(y,jaw){
        // The vault, recessed orbits and hinged jaw share the neck's frame.
        // Reuse the rear support point from the old tapered skull on both meshes.
        const soft=renderer.soft,rear=soft?.096:.08314;
        const ivory=tint([.62,.57,.49]),boneLight=tint([.50,.46,.41]),ochre=tint([.36,.30,.24]);
        const shade=tint([.21,.18,.16]),umber=tint([.105,.075,.064]),hollow=[.022,.012,.012];
        const enamel=tint([.76,.69,.54]);
        // A defeated skeleton loses its eye light as it settles. Keep the
        // sockets and eye geometry intact; reduced motion settles at once.
        const glow=1-Math.min(1,Math.max(0,fall/(Math.PI*.5)));
        const eyeTint=color=>color.map((value,i)=>value*glow+hollow[i]*(1-glow));
        const ember=eyeTint([1.6,.14,.022]),fire=eyeTint([2,.86,.19]);
        for(const side of [-1,1]){
          const at=(x,d,h)=>project(side*x,y+d,h);
          const facet=(color,a,b,c,d=c)=>quad(color===hollow||color===ember||color===fire?'plain':'bone',a,b,c,d,color);
          const lit=side<0?ivory:boneLight;
          const arc=(width,depth,h)=>[at(0,-rear*depth,h),at(.071*width,-.070*depth,h),
            at(.098*width,0,h),at(.079*width,.050*depth,h),at(0,.074*depth,h)];
          const ear=arc(.93,1,.89134),temple=arc(1,.99,.954),dome=arc(.78,.77,1.007);
          const sides=[ochre,lit,ochre,shade],crown=[lit,boneLight,lit,ivory];
          for(let j=0;j<4;j++){
            facet(sides[j],ear[j],ear[j+1],temple[j+1],temple[j]);
            facet(crown[j],temple[j],temple[j+1],dome[j+1],dome[j]);
          }
          if(soft){
            // Pair neighbouring triangles over the crown and skull base.
            for(let j=0;j<4;j+=2){
              facet(shade,ear[j],ear[j+1],ear[j+2],at(0,0,.850));
              facet(lit,dome[j],dome[j+1],dome[j+2],at(0,-.009,1.027));
            }
          }else{
            const base=arc(.55,.53,.852),top=at(0,-.009,1.027);
            for(let j=0;j<4;j++){
              facet(shade,base[j],base[j+1],at(0,0,.844));
              facet(j<2?ochre:shade,base[j],base[j+1],ear[j+1],ear[j]);
              facet(lit,dome[j],dome[j+1],top);
            }
          }
          // Cast a brow over the eye socket. The ember sits behind its lip.
          const brow=at(.012,.115,.942),arch=at(.072,.092,.965),rim=at(.082,.079,.923);
          const cheek=at(.066,.094,.899),inner=at(.022,.110,.907),bridge=at(0,.123,.918);
          const browTop=at(0,.087,.980);
          facet(lit,dome[4],dome[3],arch,browTop);
          facet(ochre,dome[3],temple[2],rim,arch);
          facet(ivory,browTop,arch,brow,at(0,.117,.945));
          facet(ochre,at(0,.117,.945),brow,inner,bridge);
          if(soft){
            facet(hollow,brow,arch,rim,inner);
            facet(umber,rim,cheek,inner);
            facet(ember,at(.026,.109,.930),at(.059,.099,.942),at(.052,.101,.920),at(.034,.108,.919));
          }else{
            const pit=at(.045,.080,.930);
            facet(hollow,brow,arch,pit);
            facet(hollow,arch,rim,pit);
            facet(umber,rim,cheek,pit);
            facet(hollow,cheek,inner,pit);
            facet(hollow,inner,brow,pit);
            facet(ember,at(.026,.098,.930),at(.059,.090,.942),at(.052,.091,.920),at(.034,.096,.919));
            facet(fire,at(.039,.099,.930),at(.049,.097,.934),at(.046,.098,.922),at(.041,.099,.923));
          }
          // Cheek arch, nasal cavity and upper palate.
          const ridge=at(.092,.054,.904),nose=at(.018,.116,.887),lip=at(.042,.103,.883);
          facet(ochre,temple[2],ear[2],ridge,rim);
          facet(lit,rim,ridge,cheek);
          facet(ochre,ridge,ear[2],lip,cheek);
          facet(lit,cheek,lip,nose,inner);
          facet(boneLight,inner,nose,bridge);
          facet(hollow,bridge,nose,at(0,.118,.891));
          facet(ivory,nose,at(0,.118,.891),at(0,.118,.881),lip);
          const hinge=at(.071,.012,.887),angle=at(.065,.035,jaw+.003),chin=at(.038,.089,jaw-.009);
          const gum=at(.042,.102,jaw+.015),centre=at(0,.108,jaw+.014);
          facet(umber,hinge,ear[2],ridge,lip);
          facet(hollow,lip,at(0,.118,.881),centre,gum);
          if(soft)facet(ochre,hinge,lip,gum,angle);
          else{
            const notch=at(.061,.048,.883);
            facet(hollow,notch,lip,gum);
            facet(ochre,hinge,notch,gum,angle);
          }
          facet(shade,angle,gum,chin,at(.046,.016,jaw));
          facet(lit,chin,gum,centre,at(0,.097,jaw-.012));
          facet(ochre,at(0,.097,jaw-.012),chin,angle,at(0,.014,jaw));
          if(soft){
            facet(enamel,at(.002,.121,.883),at(.017,.118,.883),at(.016,.118,.866),at(.003,.121,.866));
            facet(ivory,at(.020,.116,.883),at(.036,.112,.883),at(.035,.112,.868),at(.021,.116,.868));
          }else for(let i=0;i<3;i++){
            const x=.002+i*.013,d=.121-i*.005;
            facet(i===2?boneLight:enamel,at(x,d,.883),at(x+.011,d-.003,.883),
              at(x+.010,d-.004,.867+i*.002),at(x+.001,d,.867+i*.002));
            facet(lit,at(x,.112-i*.003,jaw+.013),at(x+.011,.110-i*.003,jaw+.013),
              at(x+.010,.110-i*.003,jaw+.022),at(x+.001,.112-i*.003,jaw+.022));
          }
          if(m.key==='fangedSkeleton'){
            const apex=at(.042,.127,.839),root=at(.041,.117,.886);
            facet(enamel,at(.032,.104,.886),root,apex);
            facet(ochre,root,at(.051,.094,.886),apex);
            if(!soft)facet(shade,at(.051,.094,.886),at(.032,.104,.886),apex);
          }
        }
      }
      // Buckle early, then release the knees before the elbow takes weight.
      // Keep boot anchors fixed and lower the whole upper body as one unit.
      let weaponContact;
      const bend=Math.min(1,fall/.9);
      const buckle=4*bend*(1-bend);
      // Load the sword-side leg, then sink across planted boots on impact.
      const load=giant?wind-strike:0;
      // Brace lower as Macar closes inside melee reach. Release into the
      // normal collapse before the elbow starts supporting the body.
      const distance=giant?Math.hypot(p.x-m.x,p.y-m.y):Infinity;
      const close=Math.min(1,Math.max(0,(2*H-2.8-distance)/1.25));
      const brace=.16*close*close*(3-2*close)*Math.max(0,1-fall/.6);
      const drop=.05*buckle*buckle+(giant?.018*wind+.071*strike+brace:0);
      if(giant){
        hip[0]=.033*load;
        chest[0]=.067*load;
      }
      const reach=Math.max(0,Math.min(1,(fall-.4)/.94));
      const splay=reach*reach*(3-2*reach);
      hip[2]-=drop;
      chest[2]-=drop;
      part(hip,chest,.20,.12,'iron',metal);part([hip[0],0,.40-drop],[hip[0],0,.52-drop],.19,.13,'cloth',leather);
      // Extend the head's tapered lower ring to the chest without adding faces.
      part(chest,[chest[0],chest[1],1.01-drop],.115,.105,'plain',skin,m.art==='goblinKing');
      if(giant){
        // The atlas depicts a flame-haired warrior in blackened gold armor.
        const flame=[1.55,.46,.08],hair=[1.22,.27,.055];
        part([chest[0],chest[1],.94-drop],[chest[0],chest[1],1.06-drop],.14,.10,'plain',hair);
        part([chest[0],chest[1]+.075,.86-drop],[chest[0],chest[1]+.092,.77-drop],.073,.035,'plain',flame);
        // Keep the scowl, fangs and flicks of fire in the head's local frame.
        const face=(x,y,h)=>project(chest[0]+x,chest[1]+y,h-drop);
        const ash=[.15,.052,.025],ember=[1.7,1.21,.42],ivory=[1.15,.94,.62];
        const jaw=.826-.026*wind;
        quad('plain',face(-.039,.129,jaw),face(-.029,.126,.863),face(.029,.126,.863),face(.039,.129,jaw),ash);
        const nose=face(0,.14,.872);
        for(const side of [-1,1]){
          part([chest[0]+side*.105,chest[1],1.01-drop],[chest[0]+side*.16,chest[1]-.018,.90-drop],.055,.05,'plain',hair);
          const f=(x,y,h)=>face(side*x,y,h);
          quad('plain',f(.006,.114,.89),f(.009,.114,.919),f(.081,.085,.944),f(.067,.094,.887),ash);
          quad('plain',f(.022,.117,.894),f(.022,.117,.908),f(.061,.106,.919),f(.054,.108,.894),ember);
          quad('plain',f(0,.111,.92),f(.027,.109,.873),nose,nose,side>0?skin:[.53,.2,.1]);
          quad('plain',f(.011,.13,.858),f(.028,.13,.858),f(.025,.132,.841),f(.025,.132,.841),ivory);
          quad('plain',f(.029,.126,.863),f(.039,.129,jaw),f(.088,.075,.8),f(.074,.085,.874),hair);
          quad('plain',f(.029,.126,.863),f(.074,.085,.874),f(.044,.086,.894),f(.014,.115,.874),flame);
          for(let i=0;i<3;i++){
            const x=i*.027,tip=f(x+.016,.145,.694+i*.034+.018*wind);
            quad('plain',f(x,.133,jaw),f(x+.028,.133,jaw),tip,tip,i%2?hair:flame);
          }
          for(let i=0;i<4;i++){
            const x=.047+i*.034,h=1.01-i*.029;
            const tip=f(x+.076,.014,h+.102-.018*i+.045*wind);
            quad('plain',f(x,.087,h),f(x+.058,.074,h-.042),tip,tip,flame);
            quad('plain',f(x+.058,.074,h-.042),f(x,-.07,h),tip,tip,hair);
            quad('plain',f(x,-.07,h),f(x,.087,h),tip,tip,hair);
          }
        }
      }else part([0,chest[1],.94-drop],[0,chest[1],1.04-drop],.13,.12,'iron',metal,m.art==='goblinKing');
      if(m.art==='kobold'){
        // Small ear fins and a short copper muzzle under the plain iron cap.
        const face=(x,y,h)=>project(x,chest[1]+y,h-drop);
        const hide=tint([.405,.187,.12]),ridge=tint([.615,.342,.208]);
        const fold=tint([.23,.082,.065]),dark=tint([.045,.019,.014]),eye=tint([1.65,.82,.1]);
        const brow=face(0,.113,.942),bridge=face(0,.119,.866),chin=face(0,.113,.767);
        for(const side of [-1,1]){
          const f=(x,y,h)=>face(side*x,y,h);
          const tip=f(.16,-.031,.932),rim=f(.127,.016,.882),base=f(.096,.035,.827);
          quad('plain',base,rim,tip,base,fold);
          quad('plain',f(.092,.044,.926),tip,rim,base,ridge);
          const temple=f(.087,.084,.938),cheek=f(.083,.089,.818);
          quad('plain',brow,temple,cheek,chin,hide);
          quad('plain',temple,f(.116,.01,.92),f(.108,.023,.788),cheek,fold);
          quad('plain',f(.011,.118,.911),f(.085,.094,.922),f(.069,.104,.866),f(.019,.118,.872),dark);
          quad('plain',f(.023,.119,.901),f(.071,.105,.91),f(.061,.11,.886),f(.03,.12,.881),eye);
          if(!renderer.soft){
            // Fine brow ridges, slit pupils and paired ivory teeth.
            quad('plain',f(.008,.12,.914),f(.09,.095,.926),f(.082,.09,.94),f(.012,.119,.93),ridge);
            quad('plain',f(.044,.118,.903),f(.052,.116,.904),f(.05,.118,.886),f(.046,.119,.886),dark);
            quad('plain',f(.034,.138,.81),f(.05,.135,.81),f(.046,.135,.785),f(.043,.136,.785),tint([.95,.74,.44]));
          }
          const lip=f(.051,.133,.808);
          quad('plain',bridge,f(.068,.105,.863),lip,face(0,.144,.827),side>0?hide:ridge);
          quad('plain',f(.068,.105,.863),cheek,chin,lip,fold);
        }
        quad('plain',face(-.051,.133,.808),face(0,.144,.827),face(.051,.133,.808),chin,hide);
        quad('plain',face(-.029,.139,.843),face(.029,.139,.843),face(.017,.148,.819),face(-.017,.148,.819),dark);
      }
      if(m.art==='sergeant'||m.art==='chieftain'){
        // The sergeant has long swept ears and a hooked nose. The kobold
        // wears shorter ear fins above a broad, red, toothy muzzle.
        const kobold=m.art==='chieftain';
        const face=(x,y,h)=>project(x,chest[1]+y,h-drop);
        const hide=tint(kobold?[.405,.187,.12]:[.29,.34,.12]);
        const ridge=tint(kobold?[.615,.342,.208]:[.61,.63,.23]);
        const fold=tint(kobold?[.23,.082,.065]:[.16,.19,.054]);
        const eye=tint(kobold?[1.78,.47,.07]:[1.65,.82,.1]);
        const dark=tint([.045,.019,.014]),ivory=tint([.89,.75,.48]);
        const nose=face(0,kobold?.154:.15,kobold?.853:.839);
        for(const side of [-1,1]){
          const f=(x,y,h)=>face(side*x,y,h);
          const tip=kobold?f(.178,-.05,1.016):f(.216,-.046,.955);
          const root=f(.092,.039,.93),rim=f(.139,.026,.906),base=f(.102,.025,.841);
          quad('plain',base,rim,tip,base,fold);
          quad('plain',root,tip,rim,base,ridge);
          const temple=f(.074,.095,.934),cheek=f(.073,.098,.777);
          quad('plain',f(0,.108,.94),temple,cheek,f(0,.11,.766),hide);
          quad('plain',temple,f(.12,0,.921),f(.117,.007,.784),cheek,fold);
          quad('plain',cheek,f(.117,.007,.784),f(.072,.02,.736),f(0,.088,.734),hide);
          quad('plain',f(0,.13,.804),f(.06,.12,.813),cheek,f(0,.088,.734),side>0?fold:hide);
          quad('plain',f(.01,.113,.9),f(.089,.098,.921),f(.073,.107,.869),f(.023,.113,.873),dark);
          quad('plain',f(.028,.116,.893),f(.065,.11,.905),f(.059,.113,.887),f(.034,.116,.882),eye);
          quad('plain',f(0,.114,.896),f(.091,.1,.918),f(.08,.093,.941),f(.019,.111,.93),ridge);
          const lip=f(kobold?.078:.042,.123,.845);
          quad('plain',f(0,.116,.907),lip,f(kobold?.057:.013,.14,.836),nose,side>0?hide:ridge);
          quad('plain',f(0,.132,.843),lip,f(.054,.117,.805),f(0,.127,.796),dark);
          quad('plain',f(.035,.14,.84),f(.057,.133,.84),f(.043,.139,kobold?.792:.811),f(.035,.14,.84),ivory);
          if(!renderer.soft){
            quad('plain',f(.012,.139,.841),f(.027,.139,.84),f(.018,.14,.824),f(.012,.139,.841),ivory);
            quad('plain',f(.054,.113,.873),f(.099,.074,.899),f(.091,.081,.857),lip,ridge);
            quad('plain',f(.043,.117,.899),f(.05,.117,.901),f(.048,.117,.886),f(.044,.117,.886),dark);
            quad('plain',f(.009,.149,.852),f(.024,.143,.86),f(.022,.145,.851),f(.011,.15,.847),fold);
          }
        }
      }
      if(m.art==='goblinKing'){
        // Attach the entire scowl to the head so it follows hits and falls.
        const face=(x,y,h)=>project(x,chest[1]+y,h-drop);
        const shadow=[.075,.045,.035],olive=tint([.26,.32,.12]),lime=tint([.56,.63,.29]);
        const nose=face(0,.149,.861),lip=.835-.007*wind;
        quad('plain',face(-.055,.112,.846),face(-.035,.122,lip),face(.035,.122,lip),face(.055,.112,.846),shadow);
        for(const side of [-1,1]){
          const f=(x,y,h)=>face(side*x,y,h);
          const tip=f(.217,-.058,.966),fold=f(.148,.027,.899);
          quad('plain',f(.098,.01,.847),fold,tip,f(.091,.038,.932),olive);
          quad('plain',f(.091,.038,.932),fold,tip,f(.119,-.036,.943),lime);
          quad('plain',f(.008,.107,.895),f(.077,.101,.908),f(.064,.102,.878),f(.018,.106,.881),shadow);
          quad('plain',f(.024,.109,.892),f(.061,.109,.9),f(.054,.109,.888),f(.029,.109,.886),[1.88,1.08,.17]);
          quad('plain',f(0,.11,.922),f(.03,.109,.867),f(.011,.13,.85),nose,side>0?lime:olive);
          quad('plain',f(.034,.127,.811),f(.054,.122,.819),f(.059,.13,.865),f(.047,.135,.843),[.8,.77,.62]);
          quad('plain',f(.017,.109,.874),f(.094,.075,.886),f(.071,.085,.792),f(.027,.107,.805),olive);
          if(!renderer.soft){
            quad('plain',f(.003,.111,.896),f(.086,.088,.914),f(.076,.071,.946),f(.012,.107,.922),lime);
            quad('plain',f(.116,.031,.874),f(.134,.027,.877),f(.128,.034,.839),f(.116,.035,.839),[1.41,.83,.21]);
          }
        }
        // The source painting has a gold crown. Keep its full silhouette
        // on the low-detail mesh without adding another set of tubular joints.
        const crown=(i,h)=>at([.136*directions[i][0],chest[1]+.122*directions[i][1],h-drop]);
        const gold=[1.08,.81,.36];
        for(let i=0;i<N;i++){
          const k=(i+1)%N,low=crown(i,.995),high=crown(i,1.045),
            nextLow=crown(k,.995),nextHigh=crown(k,1.045);
          const point=at([.068*(directions[i][0]+directions[k][0]),
            chest[1]+.061*(directions[i][1]+directions[k][1]),1.125-drop]);
          quad('gold',low,nextLow,nextHigh,high,gold);
          quad('gold',high,nextHigh,point,high,gold);
        }
      }
      for(const side of [-1,1]){
        const stride=giant?1-Math.min(1,1.8*(wind+strike)):1;
        const step=side*gait*.95*stride,sideStep=side*lateral*stride;
        const lift=Math.max(0,side*liftPhase)*.35*.95*stride;
        const knee=[side*(.105+.035*buckle)+sideStep*.32,step+.09*buckle,.24+lift*.5-.5*drop];
        const foot=[side*(giant?.15:.12)+sideStep*.65,-step*.7,.06+lift];
        if(giant){
          knee[0]+=side*(.024+.25*brace)+hip[0];
          knee[1]+=.55*brace+(.052+.025*side)*wind+(.106-.035*side)*strike;
        }
        part([hip[0]+side*.10,0,.46-drop],knee,.079,.077,'cloth',leather);
        part(knee,foot,.065,.066,'iron',metal);part(foot,[foot[0],foot[1]+.10,foot[2]],.077,.05,'iron',metal);
        // Let one arm trail out. The opposite elbow retains its support pose.
        const spread=side===1?splay:0;
        const shoulder=[chest[0]+side*.22,chest[1]-side*.068*load,.75-drop+side*.032*load];
        const elbow=[side*(.28+.18*wind)+.105*spread,side===1?-.28*wind+.27*strike:.10,.57+.23*wind-drop+.075*spread];
        // Fold forearms toward the torso during a fall to clear the floor.
        const hand=[side*(.30-.45*strike)+.205*spread,(side===1?-.38*wind+.52*strike:.19)*fallCos,.43+.49*wind+.10*strike-drop+.115*spread];
        // The off hand braces outside the cuirass. Limit the sword's
        // forward travel when the player closes inside a full-length slam.
        const playerRange=giant&&side===1&&strike?distance/H:Infinity;
        const reachScale=Math.min(1,playerRange/1.5);
        const pitch=giant&&side===1?.2+.53*wind+(1.78-.75*brace)*strike:0;
        const turn=giant&&side===1?.42+1.67*wind-(2.17-.99*reachScale+.9*brace)*strike:0;
        if(giant&&(strike||wind)){
          hand[0]=side*(.30-(side===1?.18:.03)*strike);
          if(side===1){
            hand[0]+=.20*wind+(.09+.35*brace)*strike;
            hand[1]=(-.09*wind+(.15+.27*reachScale)*strike)*fallCos;
            // Bring the wrist up through the tighter arc so the point stays
            // in view instead of following the knees down below the camera.
            hand[2]+=(.175+brace)*strike-.095*wind;
            elbow[2]+=.65*brace*strike;
            elbow[1]=-.28*wind+.26*strike;
            // The sword points straight forward midway through the arc.
            // Draw the wrist back while keeping guard-to-tip length fixed.
            const tuck=Math.max(0,hand[1]+.59*Math.sin(pitch)*Math.cos(turn)+.18-playerRange);
            hand[0]+=.48*tuck;
            hand[1]-=tuck;
            elbow[0]+=.33*tuck;
            elbow[1]-=.65*tuck;
          }else{
            elbow[0]+=.035*load;
            hand[0]+=.055*load;
            hand[1]-=.07*strike;
          }
        }
        const scepter=side===1&&m.art==='goblinKing';
        if(scepter){
          // Carry the grip wide until the haft clears the coat. A sweep
          // crosses the body while an overhead slam finishes near center.
          // Tuck the elbow as Macar closes inside the swing.
          const extension=strike?Math.min(1,Math.hypot(p.x-m.x,p.y-m.y)/(.72*H)):1;
          const across=m.attack==='Sweep'?.42:.23;
          elbow[1]-=.27*strike*(1-extension);
          elbow[0]-=across*.40*strike;
          hand[0]=.30+.205*spread+.115*wind-across*strike*strike;
          hand[1]=(.16-.08*wind+(.32*extension-.16)*strike)*fallCos;
          hand[2]-=.18*wind;
        }
        part(shoulder,elbow,.085,.085,'iron',metal);part(elbow,hand,.063,.062,'plain',skin);
        if(giant)part(shoulder,[shoulder[0]+side*.10,shoulder[1],shoulder[2]-.03],.10,.085,'gold',[.95,.62,.23]);
        if(giant){
          // Rotate knuckles, guard and cutting edge around the same wrist.
          // The overhead stroke finishes below the hand, point toward the floor.
          const sp=Math.sin(pitch),cp=Math.cos(pitch),st=Math.sin(turn),ct=Math.cos(turn);
          // Roll the wrist as the edge turns over, exposing the knuckles.
          const roll=side===1?.68+1.32*wind-2.39*strike:0;
          const sr=Math.sin(roll),cr=Math.cos(roll);
          function grip(along,across=0,depth=0){
            const x=across*cr-depth*sr,d=across*sr+depth*cr;
            const reach=along*sp+d*cp;
            return project(hand[0]+x*ct+reach*st,hand[1]+reach*ct-x*st,hand[2]+along*cp-d*sp);
          }
          const crease=[.31,.11,.067],light=[.86,.43,.24],shade=[.59,.25,.14];
          for(let i=0;i<4;i++){
            const base=-.059+.028*i,r=.047-.003*Math.abs(i-2);
            const a=grip(base,-r,.015),b=grip(base,-r*.68,.056),c=grip(base,r*.68,.056),d=grip(base,r,.015);
            const top=base+.026;
            const e=grip(top,-r,.015),f=grip(top,-r*.68,.056),h=grip(top,r*.68,.056),j=grip(top,r,.015);
            quad('plain',a,b,f,e,shade);
            quad('plain',b,c,h,f,light);
            quad('plain',c,d,j,h,shade);
            quad('plain',a,d,c,b,crease);
            quad('plain',e,f,h,j,i===3?light:crease);
          }
          const thumb=grip(.019,-side*.052,.044),joint=grip(.027,-side*.026,.074);
          const end=grip(-.005,side*.012,.068),root=grip(-.026,-side*.044,.037);
          quad('plain',thumb,joint,end,root,shade);
          quad('plain',thumb,grip(.053,-side*.02,.052),joint,thumb,light);
          quad('plain',joint,grip(.053,-side*.02,.052),grip(.018,side*.018,.062),end,skin);
          if(side===1){
            const gilt=[1.02,.64,.29],bronze=[.67,.37,.14],wrap=[.32,.16,.08];
            function block(lo,hi,w,d,tone){
              const ring=z=>[grip(z,-w,-d),grip(z,w,-d),grip(z,w,d),grip(z,-w,d)];
              const a=ring(lo),b=ring(hi);
              for(let i=0;i<4;i++){
                const j=(i+1)%4;
                quad('plain',a[i],a[j],b[j],b[i],i===2?tone:bronze);
              }
              quad('plain',a[0],a[3],a[2],a[1],bronze);
              quad('plain',...b,tone);
            }
            block(-.15,.105,.019,.019,wrap);
            block(-.162,-.122,.031,.032,gilt);
            block(.091,.118,.094,.024,gilt);
            const section=(h,w,d)=>[grip(h,-w),grip(h,0,d),grip(h,w),grip(h,0,-d)];
            const rings=[section(.118,.044,.029),section(.21,.069,.038),section(.47,.053,.032),section(.59,0,0)];
            // Match the contact cue to the striking section of the actual sword.
            const [x,y,z]=grip(.118+(.59-.118)*.57);
            weaponContact={x,y,z};
            const steel=[1.18,.69,.43],iron=[.86,.54,.39],fire=[1.62,.57,.08];
            for(let i=0;i<4;i++){
              const j=(i+1)%4;
              for(let k=0;k<3;k++){
                const a=rings[k],b=rings[k+1];
                quad('iron',a[i],a[j],b[j],b[i],i%2?steel:iron);
              }
              if(i%2===0){
                const sign=i===0?-1:1;
                const a=grip(.21,sign*.076,.002),b=grip(.47,sign*.06,.002);
                quad('plain',rings[0][i],a,rings[1][i],rings[0][i],fire);
                quad('plain',rings[1][i],a,b,rings[2][i],fire);
                quad('plain',rings[2][i],b,rings[3][i],rings[3][i],fire);
              }
            }
          }
        }else if(scepter){
          // Match the painted king's gold scepter and red stone. Both ends
          // rotate about the hand. The whole assembly falls with the arm.
          const pitch=(m.attack==='Sweep'?-1.46:2.01)*strike+.72*wind;
          const sin=Math.sin(pitch),cos=Math.cos(pitch);
          const grip=(along,across=0,depth=0)=>[hand[0]+along*sin+across*cos,
            hand[1]+depth,hand[2]+along*cos-across*sin];
          const gilt=[1.18,.85,.39],ruby=[1.54,.12,.08],glint=[2,.43,.32],shade=[.89,.06,.09];
          // A straight shaft saves 2N quads for the king's curled fingers.
          // Both rings, the knuckles and the jewel share the wrist's basis.
          const shaft=h=>directions.map(([x,y])=>at(grip(h,.022*x,.022*y)));
          const shaftTone=tint(gilt);
          const lower=shaft(-.28),upper=shaft(.32);
          const butt=at(grip(-.28)),tip=at(grip(.32));
          for(let i=0;i<N;i++){
            const k=(i+1)%N;
            quad('gold',lower[i],lower[k],upper[k],upper[i],shaftTone);
            quad('gold',butt,lower[k],lower[i],butt,shaftTone);
            quad('gold',tip,upper[i],upper[k],tip,shaftTone);
          }
          const curl=renderer.soft?[[-.05,-.012],[-.033,.056],[.022,.062],[.048,-.008]]:
            [[-.05,-.012],[-.043,.042],[-.018,.064],[.022,.062],[.048,-.008]];
          const shadow=tint([.28,.38,.16]),knuckle=tint([.45,.56,.27]),palm=tint(skin);
          const sizes=[.79,.95,1,.93];
          for(let finger=0;finger<4;finger++){
            const h=(finger-1.5)*.025;
            const size=sizes[finger];
            const edge=t=>curl.map(([x,y])=>at(grip(h+t*size+x*.10,x*size,y*size)));
            const left=edge(-.012),right=edge(.012);
            for(let i=1;i<curl.length;i++){
              const color=i===1?palm:i===curl.length-1?shadow:knuckle;
              quad('plain',left[i-1],right[i-1],right[i],left[i],color);
            }
          }
          const ring=(radius,depth)=>directions.map(([x,h])=>at(grip(.35+radius*h,radius*x,depth)));
          const front=ring(.080,.027),back=ring(.080,-.027);
          const inset=ring(.059,.035),rear=ring(.059,-.035);
          const gem=at(grip(.35,0,.062)),reverse=at(grip(.35,0,-.062));
          for(let i=0;i<N;i++){
            const k=(i+1)%N;
            const facet=i===1?glint:i>=N/2?shade:ruby;
            quad('gold',back[i],front[i],front[k],back[k],gilt);
            quad('gold',front[i],inset[i],inset[k],front[k],gilt);
            quad('gold',rear[i],back[i],back[k],rear[k],gilt);
            quad('plain',gem,inset[k],inset[i],gem,facet);
            quad('plain',reverse,rear[i],rear[k],reverse,facet);
          }
          if(m.casting&&m.wind)return {x:gem[0],y:gem[1],z:gem[2]};
          // Keep the melee burst on the visible striking half of the gold shaft.
          const [x,y,z]=at(grip(.08));
          weaponContact={x,y,z};
        }else if(side===1){
          const tip=[hand[0]+.15-.32*strike,hand[1]+(.13+.28*strike)*fallCos,hand[2]+.46-.52*strike];
          part(hand,tip,.035,.018,'iron',[1.5,1.4,1.2]);
          if(m.art==='sergeant'||m.art==='chieftain'||m.art==='kobold'){
            // Keep the burst on the blade, close enough to the guard for short thrusts.
            const [x,y,z]=at(hand.map((v,i)=>v+.06*(tip[i]-v)));
            weaponContact={x,y,z};
          }
          part([hand[0]-.08,hand[1],hand[2]],[hand[0]+.08,hand[1],hand[2]],.025,.025,'gold',metal);
        }
      }
      return weaponContact;
    }
    // The curved blade can drop below the action bar or leave a narrow
    // viewport sideways. Project the card after its inset and camera push.
    function goblinContact(m,tip,z,size){
      if(!tip||chase)return tip;
      const hit=m.outcome==='hit',push=hit?.05:0;
      const x=tip.x-eye[0],y=tip.y-eye[1],dz=tip.z-eye[2];
      const along=x*sn-y*cs-push/.84,depth=along*ch+dz*sh;
      const vertical=(dz*ch-along*sh)*fy,bottom=hit?clamp(1-140/h,.52,.75):1;
      if(Math.abs(x*cs+y*sn)*fx<depth&&vertical<depth&&vertical>=-bottom*depth)return tip;
      // A flanking goblin can reach into view while its hood stays outside.
      const dx=m.x-eye[0],dy=m.y-eye[1],hood=z+size*.85;
      const forward=dx*sn-dy*cs-push/.64,hoodDepth=forward*ch+(hood-eye[2])*sh;
      if(Math.abs(dx*cs+dy*sn)*fx>=hoodDepth||Math.abs((hood-eye[2])*ch-forward*sh)*fy>=hoodDepth)return tip;
      return {x:m.x,y:m.y,z:hood,inset:.36};
    }
    for(const m of g.corpses||[])if(visible(m)){
      const u=quiet?1:Math.min(1,Math.max(0,(g.time-m.fallenAt)/.72));
      const fall=Math.PI*.5*u*u*(3-2*u);
      const floor=source.floorAt(m.x,m.y),z=floor+.045;
      const beast=animal(m,z);
      shadow(beast?.stance||m,z,m.size*(.66+u*.17),m.size*(.43+u*.19));
      if(beast||miniature(m,z,m.yaw??0))continue;
      if((m.key==='xorn'&&m.art==='hulk'||m.key==='earthElemental12'&&m.art==='stone')&&style!=='Painted')
        mineralBody(m,floor,m.yaw??0,quad,triangle,
          m.key==='earthElemental12'?camera:null,0,0,0,0,fall/(Math.PI*.5));
      else if(rigged(m))fighter(m,floor,fall);
      else pose(m,z,0,1,1,{x:0,y:0},[.78,.68,.64],fall);
    }
    for(const m of g.mobs)if(visible(m)){
      // The first draw can precede the tick that records a saved defeat.
      if(m.hp<=0)continue;
      const z=source.floorAt(m.x,m.y),size=m.size;
      const phase=t*(m.mode==='chase'?10:3)+m.phase;
      const wind=m.wind?clamp(1-m.wind/(m.duration||(m.casting ? .84 : .58)),0,1):0;
      const anticipation=m.wind?Math.sin(wind*Math.PI*.5):0;
      // The duel opening is a vulnerability window, not an extended swing.
      const exposed=m.chapelDuel===true&&m.counterWindow>0;
      const follow=!exposed&&m.attack!=='Breath'&&m.recovery?Math.pow(m.recovery/.46,2):0;
      const hit=m.flash?Math.min(1,m.flash/.32):0;
      const dx=p.x-m.x,dy=p.y-m.y,d=Math.hypot(dx,dy)||1;
      const release=clamp((wind-.64)/.36,0,1);
      const impact=m.wind?release*release*(3-2*release):follow;
      const coil=anticipation*(1-impact);
      // Keep the painted Queen’s fangs clear of the camera during a point-blank pounce.
      const lunge=m.key==='spiderQueen'?clamp(d-1.35,0,.8):.8;
      const motion=quiet?0:impact*(m.casting ? .18 : m.attack==='Pounce' ? lunge : .5)-coil*.23-hit*.22;
      const shift={x:dx/d*motion,y:dy/d*motion};
      const gait=quiet?0:Math.sin(phase)*(m.mode==='chase' ? .075 : .018);
      const slam=m.attack==='Slam',sweep=m.attack==='Sweep';
      const lean=quiet?0:gait+(sweep ? .32:.11)*(impact-coil)-hit*.16;
      const stretch=quiet?1:1+coil*(slam||m.casting ? .13:-.11)-impact*(slam ? .22:.04);
      if(sweep||slam)swingArc(m,z);
      const modeled=animal(m,z+.015)||miniature(m,z+.015,m.yaw??Math.atan2(dx,-dy));
      const stance=modeled?.stance||m;
      shadow(stance,z+.032,size*.57,size*.28);
      let proceduralContact,castingHand,paintedGiant=false,bodyHeight=size*.53;
      if(!modeled){
        if((m.key==='xorn'&&m.art==='hulk'||m.key==='earthElemental12'&&m.art==='stone')&&style!=='Painted'){
          proceduralContact=mineralBody(m,z,m.yaw??Math.atan2(dx,-dy),quad,triangle,camera,
            fighterGait(m,quiet),quiet?0:coil,quiet?0:impact,hit);
          if(m.casting)castingHand=proceduralContact;
        }else if(rigged(m)){
          proceduralContact=fighter(m,z+.018,0,quiet?0:coil,quiet?0:impact,hit,
            fighterGait(m,quiet),fighterGait(m,quiet,m.moveSide??0),quiet);
          // Keep the body cue when the thrust leaves the frame or drops
          // into the action bar. Reserve extra space on short screens.
          if(proceduralContact&&m.recovery&&(m.art==='sergeant'||m.art==='chieftain'||m.art==='kobold')){
            const x=proceduralContact.x-eye[0],y=proceduralContact.y-eye[1],dz=proceduralContact.z-eye[2];
            // The hit card moves another .05 toward the camera after
            // the 16% inset. Test its final centre on compact screens.
            const compact=!chase&&h<=580;
            const push=compact&&(!m.outcome||m.outcome==='hit') ? .05/.84 : 0;
            const along=x*sn-y*cs-push,depth=along*ch+dz*sh;
            const vertical=(dz*ch-along*sh)*fy,bottom=clamp(1-140/h,.52,.75);
            if(Math.abs(x*cs+y*sn)*fx>.93*depth||vertical>.93*depth||vertical< -bottom*depth){
              // Centre the cue on the short kobold when its blade leaves view.
              if(m.art==='kobold'){
                // Clear the helmet even at close range.
                proceduralContact={x:m.x,y:m.y,z:z+size*.85,inset:.36};
              }else{
                proceduralContact=null;
                // Keep the upper shield clear of Block on short screens.
                if(compact)bodyHeight=clamp(1.3,bodyHeight,size*.66);
              }
            }
          }
          if(m.art==='goblinKing'&&m.casting)castingHand=proceduralContact;
          if(m.roar>0||m.blessed>0){
            // Clear the prototype mesh's solid breastplate.
            const x=m.x-sn*size*.17,y=m.y+cs*size*.17;
            if(m.roar>0)warCry({x,y,z:z+size*.69},size,m.roar);
            if(m.blessed>0)blessing({x,y,z:z+size*.51},size,m.blessed);
          }
        }else{
          const lift=m.attack==='Pounce' ? .27*impact : m.casting&&m.art!=='ember'&&m.art!=='undying'&&m.art!=='matron'&&m.art!=='dragon'&&m.art!=='eye'&&m.art!=='goblinKing' ? .17*coil : 0;
          castingHand=pose(m,z+.018+(quiet?0:lift),lean,stretch,quiet?1:1+.14*impact,shift,hit?[1.6,.55,.43]:1.02,0,wind);
          paintedGiant=m.key==='firegiant';
          if(paintedGiant)proceduralContact=castingHand;
        }
      }
      if(m.flee&&m.art==='goblinKing')flightTrail(m);
      if(m.wind&&!m.casting)card('attack',stance,z-.21,.46,size*1.25,.29+anticipation*.8,.13);
      if(m.key==='hellHound'&&m.attack==='Pounce'&&m.wind>0&&!m.casting){
        // Frame the crouch outside the central Block hint. The embers draw
        // inward as the hound commits, staying still with reduced motion.
        const charge=quiet?1:anticipation;
        // Limit the spread at close range so both tips fit on portrait
        // screens and the left glow stays clear of landscape health bars.
        const halfView=Math.max(.1,d-.09)/fx;
        const spread=Math.min(size*.55,halfView*(aspect<1?.72:.37));
        for(const side of [-1,1]){
          const r=side*spread*(1-.095*charge);
          const at={x:stance.x+cs*r,y:stance.y+sn*r};
          const h=z+size*(aspect<1?.60:.76),w=Math.min(size*.24,spread*.48)*(.75+.25*charge);
          card('glare',at,h-w*.5,w,w,[2.6,1.1+.8*charge,.55],.08);
          const tip=(u,v)=>[at.x+cs*side*u*w-sn*.09,at.y+sn*side*u*w+cs*.09,h+v*w];
          quad('flame',tip(-.28,-.36),tip(.16,-.36),tip(.56,.56),tip(.23,.56),[1.6,1.2,.75]);
        }
      }
      if(m.wind&&!m.casting&&modeled?.fangs)for(const at of modeled.fangs)fangLight(at,size,wind);
      if(m.stagger&&!paintedGiant)card('glare',stance,z+size*.9,.27,.8,.77,.05);
      if(m.wind&&m.casting){
        // A chest-centred glow disappears behind the drow's armor.
        const palm=modeled&&m.art==='elf'&&root.MacarFigures.contact(m);
        if(castingHand&&m.art==='goblinKing'){
          const r=size*(.076+.038*anticipation);
          card('glare',castingHand,castingHand.z-r,r*2,r*2,.93+anticipation*1.23,.048);
        }else if(castingHand&&(m.art==='eye'||m.art==='ember'))card('aura',castingHand,castingHand.z-size*.085,size*.17,size*.17,.79+anticipation*1.14,.06);
        else if(castingHand&&m.art==='dragon')card('attack',castingHand,castingHand.z-size*.083,size*.166,size*.166,.97+anticipation*1.44,.065);
        else if(castingHand)card('aura',castingHand,castingHand.z-size*.15,size*.30,size*.30,.72+anticipation*1.15,.08);
        else if(palm)card('aura',palm,palm.z-size*.23,size*.46,size*.46,.8+1.3*anticipation,.12);
        else card('aura',m,z+size*.42,size*.8,size*.8,.55+anticipation);
      }
      const effectRecovery=attackEffectRecovery(m);
      if(effectRecovery&&!m.casting&&!quiet){
        // Freeze the burst at first contact. Following a bouncing limb
        // pulls the sparks back through the attacker as it recoils.
        let impact=contacts.get(m);
        if(!impact||impact.hit!==m.hits){
          const reach=Math.min(.76,d*.4),offset=Math.min(.31,size*.16);
          // A previous renderer may have cached a muzzle or weapon contact.
          // Only reuse it when this frame actually drew the articulated model.
          let pt=modeled?(m.muzzle||root.MacarFigures.contact(m)):proceduralContact;
          if(modeled&&m.art==='goblin'&&m.attack==='Sweep')
            pt=goblinContact(m,pt,z,size);
          // Pull the sprite just clear of thick metal along the sightline.
          // Its projected position stays on the material at any camera pitch.
          const inset=m.muzzle ? .075 : pt?.inset??.16;
          impact=pt?{x:pt.x+(p.x-pt.x)*inset,y:pt.y+(p.y-pt.y)*inset,z:pt.z+(Z-pt.z)*inset}:
            {x:m.x+dx/d*reach-cs*offset,y:m.y+dy/d*reach-sn*offset,z:z+bodyHeight};
          impact.hit=m.hits;
          contacts.set(m,impact);
        }
        const h=impact.z;
        if(m.outcome==='parry'){
          const u=1-clamp(effectRecovery/.46,0,1),k=clamp(1-u*2.25,0,1);
          if(k>0){
            card('aura',impact,h-.19,.38,.38,k*.9);
            if(!modeled||!m.muzzle)card('glare',impact,h-.07,.14,.14,k*1.8);
            for(let i=0;i<11;i++){
              const a=i*2.4,r=(.12+u*.86)*(.63+(i%3)*.24),w=.017*k;
              const ray=(v,s)=>[impact.x+cs*v*Math.cos(a)-sn*s,impact.y+sn*v*Math.cos(a)+cs*s,h+v*Math.sin(a)-.24*u*u];
              quad('glare',ray(r*.39,-w),ray(r,-w),ray(r,w),ray(r*.39,w),[1.8*k,3*k,8*k]);
            }
          }
        }else if(follow>.45&&(!m.outcome||m.outcome==='hit')){
          card('attack',impact,h-size*.14,size*.28,size*.35,follow*.43,.05);
        }else if(follow>.48&&m.outcome==='block'){
          card('glare',impact,h-.12,.24,.24,.65*follow);
        }
      }
      if(hit&&!quiet){
        for(let i=0;i<5;i++){
          const u=1-hit,angle=i*2.4+m.phase;
          const pt={x:m.x+Math.cos(angle)*u*.55,y:m.y+Math.sin(angle)*u*.55};
          card('attack',pt,z+size*(.48+u*.24),.09*(hit+.2),.09*(hit+.2),hit*2);
        }
      }
    }
    for(const b of g.shots){
      card('attack',b,b.z-.57,1.14,1.14,1.5);card('glare',b,b.z-.29,.58,.58,2.8);
      light(6,b,b.z,1.75);
    }
    if(g.pool&&visible(g.pool,20))poolSurface(g,quad,card,t,camera);
    const flare=g.emberFlare||g.flareImpact;
    if(flare)flareField(g,flare,quad,card,t);
    if(g.eyeGaze?.open)gazeField(g,g.eyeGaze,quad,card,t);
    // Follow the committed world-space aim even if the player circles the
    // dragon. Sample the actual cover rule rather than painting through piers.
    const breath=g.dragonBreath||g.dragonImpact;
    if(breath){
      const {x,y,yaw,length,mouth,width}=breath,dx=Math.sin(yaw),dy=-Math.cos(yaw);
      const burning=!!g.dragonImpact,life=breath.remaining/breath.duration;
      const charge=burning?life:.25+.75*(1-life);
      const at=(u,v)=>{
        const radius=(mouth+(width-mouth)*u)*.5;
        return {x:x+length*u*dx-radius*v*dy,y:y+length*u*dy+radius*v*dx};
      };
      const ground=(p,h)=>point(p,source.floorAt(p.x,p.y)+h);
      const jaw=dragonJaw||{x,y,z:source.floorAt(x,y)+2.16};
      const glow=.28+.27*charge;
      if(dragonJaw){
        card('glare',jaw,jaw.z-glow*.5,glow,glow,1.58*charge,.062);
        light(5,jaw,jaw.z,.99*charge);
      }
      // Divide the far edge too, so a blocked central ray cannot erase
      // visible fire to either side of a pillar.
      const cap=Math.ceil(width*2),rim=[2.2,.13+.42*charge,.025];
      for(let i=0;i<cap;i++){
        const a=2*i/cap-1,b=2*(i+1)/cap-1;
        if(!g.inBreath(at(.9999,(a+b)*.5),breath))continue;
        const u=1-.048/length;
        quad('plain',ground(at(1,a),.065),ground(at(1,b),.065),ground(at(u,b),.065),ground(at(u,a),.065),rim);
      }
      const count=Math.ceil(length*2);
      for(let i=0;i<count;i++){
        const u=i/count,v=(i+1)/count,mid=(u+v)*.5;
        const center=at(mid,0);
        if(ahead(center)<-1-(mouth+(width-mouth)*mid)*.5)continue;
        for(const side of [-1,1]){
          const outer=at(mid,side*.998);
          if(!g.inBreath(outer,breath))continue;
          const inset=side*(1-.096/(mouth+(width-mouth)*mid));
          const p=at(u,side),q=at(v,side);
          quad('plain',ground(p,.065),ground(q,.065),ground(at(v,inset),.065),ground(at(u,inset),.065),rim);
          const h=source.floorAt(outer.x,outer.y);
          card('glare',outer,h-.18,.48,.82,.68+charge*.54);
          const spark=(t*1.18+i*.618+side*.28+1)%1;
          card('glare',outer,h+.24,1.3,.068,.28+.37*charge);
          card('glare',outer,h+.24+spark*.85,.14,.045,2.85*charge);
          // At close range the floor drops below view. Keep the boundary
          // readable with a narrow line of suspended heat along each edge.
          quad('sheen',ground(p,.74),ground(q,.74),ground(q,.98),ground(p,.98),[1.58*charge,.48*charge,.035]);
          if(!burning)continue;
          card('attack',outer,h-.36,.91,1.09,.64*life);
        }
        if(!g.inBreath(center,breath))continue;
        const z=source.floorAt(center.x,center.y);
        const power=charge*(1-mid*.68);
        quad('sheen',ground(at(u,-1),.052),ground(at(u,1),.052),ground(at(v,1),.052),ground(at(v,-1),.052),
          [power*(burning?1.12:.29),power*.065,.013]);
        if(!burning)continue;
        // The hot core plunges from the jaw and spills out in shorter tongues.
        const arc=Math.max(0,1-mid*length/3.8);
        const flame=.54+.47*Math.sin(i*7.93-t*18);
        const altitude=.12+arc*arc*(jaw.z-z-.12);
        const jet={x:center.x+(jaw.x-x)*arc,y:center.y+(jaw.y-y)*arc};
        const size=(.76+flame*.72)*(1-.41*arc);
        // Fill the steep drop from the muzzle with smaller, closer billows.
        if(arc>0)for(let j=0;j<3;j++){
          const a=(i+(j+.5)/3)/count,k=Math.max(0,1-a*length/3.8);
          const pt=at(a,0);
          pt.x+=(jaw.x-x)*k;
          pt.y+=(jaw.y-y)*k;
          const w=(1.23-k*.83)*(.78+.11*Math.sin(i*2+j+t*17));
          card('wildfire',pt,z+.12+k*k*(jaw.z-z-.12)-w*.48,w,w*(j%2?-1:1),power*.73);
        }
        card('glare',jet,z+altitude-size*.57,size*1.45,size*1.5,power*.41);
        if(i===2||i===8)light(i===2?6:7,jet,z+altitude,power*1.46);
        for(const side of [-1,1]){
          const wave=.56*Math.sin(i*3.47+t*13+side);
          const pt=at(mid,(side+wave)*.42*(1-arc));
          if(!g.inBreath(pt,breath))continue;
          const h=source.floorAt(pt.x,pt.y),w=size*(.8+side*wave*.47)*(.45+.55*life);
          const tongue={x:pt.x+(jaw.x-x)*arc,y:pt.y+(jaw.y-y)*arc};
          card('wildfire',tongue,h+altitude-w*.28,w,w*side,power*.72);
          card('glare',tongue,h+altitude+w*.91,.082,.052,power*2.5);
        }
      }
    }
    // The spell marks a fixed position. Trace the damaging radius over ramps
    // and carry sparks high enough to be seen from *inside* the circle.
    const mark=g.galleryStrike||g.galleryImpact;
    if(mark){
      const z=source.floorAt(mark.x,mark.y),life=mark.remaining/mark.duration;
      if(g.galleryStrike){
        const rim=(i,r)=>{
          const angle=i*Math.PI/16,x=mark.x+r*Math.cos(angle),y=mark.y+r*Math.sin(angle);
          return [x,y,source.floorAt(x,y)+.06];
        };
        const r=mark.radius;
        for(let i=0;i<32;i++){
          const a=rim(i,r),b=rim(i+1,r),[x,y,h]=a;
          if(!source.clear(mark,{x,y}))continue;
          quad('plain',rim(i,r-.045),a,b,rim(i+1,r-.045),[2.4,.31+.48*(1-life),.05]);
          // A thin broken arc is visible even at level pitch from the centre.
          const arc=([x,y,z],v)=>[x,y,z+.76+v];
          quad('sheen',arc(a,0),arc(b,0),arc(b,.12),arc(a,.12),[1.3,.52,.08]);
          const spark=(t*.77+i*.381966)%1;
          card('glare',{x,y},h-.04,1.43,.14,.48);
          card('glare',{x,y},h+.65+spark*.57,.10,.05,2.7-life);
        }
        light(6,mark,z+.58,1.8-life);
      }else{
        // A fractured white core with a blue corona drops to the locked point.
        const height=source.cell(mark.x,mark.y).roof;
        function bolt(start,end,side){
          function edge(i,sign){
            const u=i/18,f=(end-i)/(end-start);
            const width=side ? .025*(1-f) : .042;
            const bend=.21*Math.sin(9*i)*Math.sin(Math.PI*u);
            const s=bend+sign*width*life+side*f*(1+.19*Math.sin(5*i));
            return [mark.x+cs*s,mark.y+sn*s,z+height*u];
          }
          for(let i=start;i<end;i++){
            quad('plain',edge(i,-1),edge(i,1),edge(i+1,1),edge(i+1,-1),[2.6,3,4]);
            const [x,y,h]=edge(i,0),r=side ? .19 : .49;
            card('aura',{x,y},h-r,r*2,r*1.65,life*(side ? .72 : 1.34));
          }
        }
        bolt(0,18,0);
        bolt(1,6,-.78);
        bolt(4,11,.86);
        light(6,mark,z+1,-3*life);
      }
    }
    if(!quiet){
      for(const a of lights)if(visible(a,12)){
        const scale=flameScale(a);
        if(!scale)continue;
        for(let i=0;i<6;i++){
          const u=(t*(.44+i*.047)+a.x*1.33+i*.193)%1;
          const pt={x:a.x+Math.sin(4*u+2*i)*u*.29*scale,y:a.y+Math.cos(8*u+i)*u*.23*scale};
          const size=scale*.038*(1-u*.72);
          card(a.ice?'aura':'glare',pt,a.z+.14*scale+u*.98*scale,size,size,2.7);
        }
      }
    }
    const palettes=[null,[.047,.116,.15],[.093,.149,.072],[.052,.119,.149],[.155,.109,.062],[.13,.066,.205],[.258,.078,.039],[.028,.176,.178],[.107,.049,.145],[.226,.102,.032],[.108,.041,.039]];
    if(tm.spell&&g.bolt){
      const end=g.bolt,life=tm.spell/.62;
      const x=p.x+.33*cs,y=p.y+.33*sn;
      for(let i=1;i<=23;i++){
        const u=i/23;
        const v={x:x+(end.x-x)*u,y:y+(end.y-y)*u};
        const z=Z-.27+(end.z-Z+.27)*u+.14*Math.sin(u*6+t*17)*(1-u);
        const rad=(i===23?1.5:.16+u*.37)*life;
        card('aura',v,z-rad/2,rad,rad,1.65);
      }
    }
    if(g.gate&&tm.gate&&!quiet){
      const A=g.gate,h=3.07*(1-tm.gate/.82);
      const at=(u,z)=>point(offset(A,A.secret.d,u,A.size-.021),A.z+z+h);
      quad('lion',at(-1.21,0),at(1.21,0),at(1.21,3.05),at(-1.21,3.05));
    }
    const mist=({forge:[.23,.065,.022],throne:[.145,.063,.052],web:[.061,.099,.128],palace:[.104,.071,.168]})[g.room.scene]||palettes[g.s.n];
    const flicker=.96+.047*Math.sin(11*t)+.026*Math.sin(t*19);
    const dynamic=finish().sort((a,b)=>texture(a.key).kind-texture(b.key).kind);
    dynamic.unshift(...animalBatches,...figures);
    renderer.draw({eye,right,up,forward,scale:[fx,fy],lamps,mist,flicker,spell:tm.spell*1.7},geo,dynamic);
    // Ease aside on approach, independent of aim and Use range.
    const altar=g.s.n===10&&g.s.flags?.set&&g.items.find(a=>a.act==='smash');
    const rite=altar?clamp((4.7-dist(p,altar))/2,0,1):0;
    const motion={rite,digging:tm.dig,interruptedDig:g.interruptedDig,remaining:tm.swing||tm.rite,blocking:g.guardPose,
      casting:tm.swing>0&&g.swingKind==='rune',time:t,walk,sway,quiet};
    let aim;
    if(seam){
      const delta=seam.map((v,i)=>v-eye[i]);
      const dot=axis=>axis[0]*delta[0]+axis[1]*delta[1]+axis[2]*delta[2];
      const depth=dot(forward);
      if(depth>.1)aim={base:root.MacarMaul.pose({...motion,digging:0,interruptedDig:0}),
        x:w*.5*(1+fx*dot(right)/depth),y:h*.5*(1-fy*dot(up)/depth)};
    }
    const rig=root.MacarMaul.pose(motion);
    if(showHero)rig.opacity=0;
    paintMaul($('maul'),rig,aim);
    $('flash').style.opacity=Math.min(1,tm.hurt*2.8+tm.spell*.98+(tm.shield>0&&!g.suppressed ? .33:0));
    $('flash').className=tm.hurt?'hurt':'magic';
  }
  // Copy the model view before repainting the paused world, using the
  // existing GL context. The gallery does not advance time or change saves.
  function gallery(canvas,art,degrees,g,quiet,style){
    if(!canvas||renderer.soft||style==='Painted')return false;
    const actor={x:0,y:0,art,size:1};
    const lamps=new Float32Array(32);
    lamps.set([-.8,.93,.7,1.12, 1.1,2.94,.2,-.73]);
    const batches=root.MacarFigures.draw(actor,0,0,true,Math.PI+degrees*Math.PI/180);
    const cam={eye:[0,3,.47],right:[1,0,0],up:[0,0,1],forward:[0,-1,0],
      scale:[5.03,5.03],lamps,mist:[.052,.054,.075],flicker:.85,spell:0};
    renderer.draw(cam,[],batches);
    canvas.getContext('2d').drawImage(scene,0,0,canvas.width,canvas.height);
    render(g,quiet,style);
    return true;
  }
  root.MacarView={prepare:prepareScene,picture,resize,render,adapt,gallery};
})(globalThis);
