/* Hand-modelled profiles in the coordinate system of the miniature paintings.
 * x is left to right, y down the page, d towards the front of the sculpt.
 * Each profile closes around an elliptical section. Backs and caps share a
 * second atlas containing the eight crests and common clothing materials.
 */
(function(root){
  'use strict';
  const {cos,sin,PI}=Math, clamp=x=>Math.min(1,Math.max(0,x));
  const catalog={
    // image size, root x, crown, sole, collar, belt, hand grip
    macar:[512,501,265,19,492,135,303,145,258],
    pordoom:[512,501,270,13,492,153,305,126,232],
    fendur:[512,501,257,17,494,137,304,216,284],
    orbo:[512,523,264,12,494,132,301,99,297],
    talpor:[512,523,258,5,495,134,296,91,194],
    goblin:[423,384,219,21,382,146,239,82,217],
    orc:[423,450,226,1,440,137,244,83,253],
    duergar:[419,466,224,18,446,139,261,130,283]
  };
  const cache=new Map(),actors=new WeakMap();
  function sculpt(art,low){
    const [W,H,X,top,sole,neck,waist,gripX,gripY]=catalog[art];
    const vertices=[],front=[],back=[],bones=[],pivots={};
    const scale=1/(sole-top);
    function joint(name,x,y,d=0){
      pivots[name]=[(x-X)*scale,d*scale,(sole-y)*scale];
    }
    joint('head',X,neck,22);joint('body',X,waist);joint('tool',gripX,gripY,91);
    joint('braid',X,neck,92);joint('cape',X,neck,-44);
    joint('arm',X-112,neck+23);joint('off',X+112,neck+23);
    joint('left',X-80,waist+27);joint('right',X+80,waist+27);
    joint('shin',X-92,sole-95);joint('boot',X+92,sole-95);
    // A cross section is [row, left, right, half depth, depth origin].
    // Split the back seam so the facial painting never repeats behind a head.
    function shape(bone,rows,n=8){
      const count=low?Math.max(3,n>>1):n;
      const boneId=Object.keys(pivots).indexOf(bone);
      if(boneId<0)throw Error('Unknown joint '+bone);
      const crest=Object.keys(catalog).indexOf(art);
      const tile=({head:[12,8,2,10,13,15,13,13][crest],body:9,tool:10,cape:crest,
        arm:14,off:14,braid:crest<2?12:13,left:9,right:9,shin:8,boot:8})[bone];
      const gap=rows.at(-1)[0]-rows[0][0]||1;
      const material=(s,t)=>[(tile%4+.025+.95*s)*W/4,(Math.floor(tile/4)+.025+.95*t)*H/4];
      const vertex=(x,y,d,s,t,shade)=>{
        vertices.push((x-X)*scale,d*scale,(sole-y)*scale,clamp(s/W),clamp(t/H),shade);
        bones.push(boneId);return bones.length-1;
      };
      for(let side=1;side>=-1;side-=2){
        // The rear and top caps use the shared clothing atlas.
        const indices=side===1?front:back;
        let last;
        for(let k=0;k<rows.length;k++){
          const [y,l,r,depth,center=0]=rows[k],ring=[];
          for(let i=0;i<=count;i++){
            const a=PI*(i/count-.5),nx=sin(a),f=cos(a),x=(l+r+(r-l)*nx)*.5;
            const fold=bone==='cape'?Math.sin(nx*19)*8:0;
            const d=center+side*f*depth+fold;
            const shade=side===1 ? .66+.37*f-.08*nx:.73+.31*f-.12*nx+fold*.011;
            const [s,t]=side===1?[x,y]:material(.5+nx*.5,(y-rows[0][0])/gap);
            ring.push(vertex(x,y,d,s,t,shade));
          }
          if(last)for(let i=0;i<count;i++){
            indices.push(last[i],last[i+1],ring[i],ring[i],last[i+1],ring[i+1]);
          }
          if(!k||k===rows.length-1){
            const shade=k ? .58:.87;
            const mid=vertex((l+r)/2,y,center,...material(.5,.5),shade);
            let prev;
            for(let i=0;i<=count;i++){
              const angle=PI*(i/count-.5),nx=sin(angle);
              const fold=bone==='cape'?sin(nx*19)*8:0;
              const border=vertex((l+r+(r-l)*nx)/2,y,center+side*cos(angle)*depth+fold,
                ...material(.5+.49*nx,.5+.49*side*cos(angle)),shade);
              if(i)back.push(mid,prev,border);
              prev=border;
            }
          }
          last=ring;
        }
      }
    }
    function oval(bone,x,y,w,h,d,r,n=6){
      shape(bone,[-.98,-.76,-.36,.16,.61,.92,.99].map(t=>{
        const a=Math.sqrt(1-t*t);
        return [y+t*h,x-a*w,x+a*w,a*r,d];
      }),n);
    }
    function limb(bone,x1,y1,x2,y2,w,d=0,r=w){
      shape(bone,[[y1,x1-w*.63,x1+w*.63,r*.7,d],[y1+14,x1-w,x1+w,r,d],
        [y2-12,x2-w,x2+w,r,d+11],[y2,x2-w*.75,x2+w*.75,r*.77,d+11]],6);
    }
    function legs(l,r,row,footL,footR,fw){
      for(const [x,toe,s] of [[l,footL,-1],[r,footR,1]]){
        const a=s<0?'left':'right',b=s<0?'shin':'boot';
        joint(a,x,row);joint(b,x,sole-87,13);
        limb(a,x,row,x,sole-68,fw*.84,0,49);
        limb(b,x,sole-95,toe,sole-18,fw*.7,4,44);
        shape(b,[[sole-58,toe-fw*.57,toe+fw*.57,39,17],[sole-39,toe-fw*.86,toe+fw*.86,61,26],
          [sole-20,toe-fw,toe+fw,72,37],[sole-4,toe-fw*.97,toe+fw*.97,72,36],[sole,toe-fw*.83,toe+fw*.83,61,36]]);
      }
    }
    function cloak(y,l,r,end){
      const height=end-y;
      shape('cape',[[y,X-74,X+74,26,-43],[y+height*.14,l+31,r-31,39,-69],
        [y+height*.43,l+21,r-21,47,-80],[y+height*.76,l+8,r-8,41,-87],
        [end-19,l,r,38,-95],[end,l+8,r-8,21,-96]],14);
    }
    function face(x,y,w=1){
      // A domed forehead, cheek line, projecting bridge and bulb of the nose.
      shape('head',[[y-63,x-35,x+35,34,29],[y-42,x-56*w,x+56*w,62,31],
        [y-17,x-60*w,x+60*w,71,35],[y+7,x-56*w,x+56*w,68,40],
        [y+32,x-40*w,x+40*w,48,46]],12);
      oval('head',x,y,22,21,106,25,9);
      for(const s of [-1,1])oval('head',x+s*59*w,y-7,14,21,34,17);
    }
    function beard(x,y,bottom,breadth){
      // Three separate volumes, with a dangling central plait.
      shape('braid',[[y-8,x-17,x+17,17,93],[y+23,x-39,x+39,36,96],
        [y+75,x-34,x+34,39,101],[bottom-35,x-22,x+22,25,105],
        [bottom,x-3,x+3,7,119]],10);
      for(const s of [-1,1]){
        const a=x+s*34,b=x+s*breadth;
        shape('braid',[[y-25,a-15,a+15,17,61],[y+8,a-33,a+33,34,81],
          [y+40,b-27,b+27,29,86],[bottom-72,b-20,b+20,24,91],
          [bottom-35,b-3,b+3,8,96]],7);
      }
    }
    function body(l,r,start,end){
      shape('body',[[start,X-55,X+55,53],[start+39,l+8,r-8,86],[waist-18,l+12,r-12,87],
        [waist+19,l+10,r-10,82],[end-16,l,r,91],[end,l+10,r-10,84]],10);
    }
    function fist(x,y,side='arm',d=98,w=34){
      oval(side,x,y,w,w*.98,d,34);
    }
    if(art==='pordoom'){
      cloak(142,133,379,411);legs(182,367,353,164,373,56);body(137,384,140,420);
      limb('arm',175,168,113,258,37,24);fist(126,233);
      limb('off',372,170,424,306,42,13);limb('off',424,255,430,359,38,42);fist(428,360,'off',62);
      face(268,140);beard(276,164,449,46);
      shape('head',[[15,245,269,15],[36,213,294,50],[81,197,334,85],
        [97,186,359,109,8],[128,153,381,129,9],[143,150,376,109,-1],[155,180,347,85,-13]],14);
      oval('head',323,62,31,42,55,34);
      shape('tool',[[108,82,112,16,91],[167,102,135,18,91],[234,112,146,18,91],[337,139,166,17,94]]);
      shape('tool',[[94,96,179,7,94],[106,67,160,11,94],[126,47,126,19,94],
        [151,36,74,9,94],[187,28,42,6,94],[216,24,26,2,94]]);
      oval('body',171,364,27,37,90,24);
    }
    if(art==='macar'){
      cloak(104,67,432,443);legs(191,346,348,176,362,48);body(152,377,111,404);
      limb('arm',167,146,113,295,43,22);fist(143,258);
      limb('off',379,137,415,286,41,21);limb('off',413,246,412,341,39,32);fist(414,339,'off',69,39);
      oval('off',370,174,61,48,23,59);
      oval('head',263,51,39,31,4,36);face(263,117);beard(270,139,355,53);
      oval('head',265,73,54,19,68,27);
      oval('body',276,287,29,29,143,16);
      shape('tool',[[93,99,131,21,91],[187,112,147,18,92],[425,155,183,17,93]]);
      shape('tool',[[88,95,118,23,98],[103,84,167,36,98],[126,48,174,47,98],
        [168,50,181,47,98],[189,66,126,32,99],[197,78,108,19,99]]);
    }
    if(art==='fendur'){
      cloak(135,61,443,424);legs(181,343,343,164,354,49);body(134,384,119,414);
      limb('arm',153,163,147,258,46,22);limb('arm',149,227,209,295,37,101);fist(214,283,'arm',147);
      limb('off',360,183,383,295,40,19);fist(362,317,'off',137);
      shape('head',[[18,244,263,15],[47,208,304,62],[87,183,333,81],
        [140,153,361,95],[156,173,349,85]],12);
      face(255,115);beard(260,140,414,49);
      shape('tool',[[245,219,237,11,142],[264,203,287,24,146],
        [290,237,350,27,151],[322,294,396,23,157],[355,387,425,9,161]]);
      shape('tool',[[255,429,447,5,165],[282,421,432,7,169],[322,389,405,8,170],
        [355,343,390,10,170],[373,280,328,6,172]],5);
    }
    if(art==='orbo'){
      cloak(108,102,427,433);legs(188,346,341,163,374,52);body(144,374,117,392);
      limb('arm',151,136,101,230,48,19);oval('arm',144,150,59,40,34,63);
      limb('arm',99,205,88,288,38,45);fist(93,295);
      limb('off',374,141,395,271,48,32);oval('off',396,273,100,130,115,31,16);
      face(261,108);beard(264,129,427,52);
      shape('head',[[14,247,277,22],[41,217,311,61],[65,197,325,87,7],
        [77,194,329,90,8],[85,199,328,78,5]],12);
      shape('tool',[[261,92,116,15,96],[408,74,101,13,95],[471,65,88,13,98]]);
      shape('tool',[[374,44,46,3,94],[397,41,76,9,94],[424,40,102,20,95],
        [458,52,86,15,94],[487,88,96,4,94]]);
    }
    if(art==='talpor'){
      cloak(114,65,448,456);legs(186,350,350,172,366,50);
      shape('body',[[93,182,325,52],[152,142,382,80],[278,154,365,93],
        [409,120,401,105],[472,134,398,112],[484,208,305,72]],12);
      limb('arm',159,112,101,231,47,22);fist(90,197);
      limb('off',373,127,439,247,50,20);oval('off',453,243,44,26,76,41);
      face(257,90);beard(266,110,244,48);
      oval('body',267,269,42,42,113,18);
      shape('tool',[[55,63,98,16,94],[195,78,103,15,94],[487,87,108,12,96]]);
      oval('tool',78,47,48,43,99,38,10);
    }
    if(art==='goblin'){
      cloak(106,122,306,310);legs(141,301,239,94,324,43);body(137,300,114,253);
      limb('arm',139,129,88,210,29,24);fist(79,219,'arm',84,27);
      limb('off',305,113,337,222,30,16);
      oval('off',354,216,51,74,87,34,10);
      shape('body',[[232,185,254,28,60],[278,196,249,33,64],[329,198,228,20,67],[350,207,209,2,71]]);
      shape('head',[[21,212,226,8],[53,179,253,52],[89,154,275,77],
        [128,143,288,70,6],[159,172,261,53,13]],12);
      shape('head',[[90,195,238,31,43],[111,168,262,50,46],[148,179,251,42,48],
        [171,191,244,27,49],[183,213,236,12,51]],12);
      oval('head',224,139,17,23,88,21);
      shape('head',[[88,125,150,11],[102,95,158,18,4],[135,123,153,17,7],[146,137,148,7,5]]);
      shape('head',[[66,329,333,3],[91,275,310,9],[132,273,291,14]]);
      shape('tool',[[11,86,94,2,85],[47,42,73,7,85],[94,19,69,10,85],[148,37,75,12,85],[195,58,88,13,85],[272,89,105,9,85]]);
      oval('tool',70,188,31,14,91,13);
    }
    if(art==='orc'){
      cloak(83,101,345,349);legs(152,311,246,132,320,51);body(126,330,91,274);
      limb('arm',128,91,70,206,46,13);limb('arm',66,178,74,263,41,35);fist(76,259);
      limb('off',320,90,376,238,46,18);limb('off',372,212,386,322,38,42);fist(382,313,'off',68);
      oval('off',334,101,62,67,33,57);
      oval('arm',116,77,76,45,19,57);
      oval('head',228,87,80,83,9,82,12);
      shape('head',[[31,213,240,21,52],[61,192,260,41,59],[88,186,268,46,61],
        [117,185,275,44,64],[145,201,261,27,58]],12);
      oval('head',228,92,16,16,105,17);
      limb('braid',228,143,232,209,19,83);
      shape('tool',[[243,64,91,18,90],[275,82,119,25,100],[309,98,151,14,108],
        [352,31,121,12,117],[384,30,83,9,118],[428,42,48,2,119]]);
    }
    if(art==='duergar'){
      cloak(103,50,392,407);legs(153,312,295,125,313,54);body(120,326,105,382);
      limb('arm',118,129,86,231,46,18);limb('arm',90,212,129,288,40,54);fist(130,285,'arm',112);
      limb('off',327,125,342,249,44,28);fist(333,248,'off',98);
      oval('arm',110,113,51,41,23,58);oval('off',331,116,42,45,29,55);
      oval('head',224,103,80,82,16,76);
      oval('head',222,90,40,35,65,40);beard(230,118,255,45);
      shape('tool',[[266,39,55,4,121],[294,28,88,17,122],[340,17,142,15,122],
        [357,12,177,12,122],[393,4,87,8,122],[406,23,36,3,122]]);
    }
    return {vertices:new Float32Array(vertices),bones:new Uint8Array(bones),
      split:front.length,indices:new Uint16Array([...front,...back]),pivots:Object.values(pivots)};
  }
  // Compose rigid transforms once per joint. Frame updates touch only indexed
  // positions. The actor owns its streaming buffer and the model is shared.
  function pose(m,time,quiet){
    const dead=m.fallenAt!=null,phase=(m.phase||0)+time*2.27;
    const smooth=t=>{const q=clamp(t);return q*q*(3-2*q)};
    const fall=dead?(quiet?1:smooth((time-m.fallenAt)/.76)):0;
    const wind=clamp(1-(m.wind||0)/(m.duration||.58));
    const ready=m.wind>0?smooth(wind/.72):0;
    const chop=m.wind>0?smooth((wind-.72)/.28):m.recovery?smooth(m.recovery/.46):0;
    const draw=ready*(1-chop);
    const pace=quiet||dead||!m.walking?0:sin((m.travelled||0)*7.2)*(m.mode==='chase' ? .64:.38);
    const hit=dead?0:clamp((m.flash||0)/.32);
    const still=quiet||dead,w=still?0:draw,c=still?0:chop;
    const breath=still?0:sin(phase),sway=still?0:sin(phase*.62);
    const stagger=still?0:sin(hit*PI);
    const slam=m.attack==='Slam',cast=m.attack==='Cast',sweep=m.attack==='Sweep';
    const config={fall,hit,lift:breath*.005+.034*pace*pace,
      // Pitch, heading, roll, then local translation.
      joints:[
        [.038*sway,.135*sway,-.031*breath,0,0,0],
        [.016*breath-.15*w+.29*c-.28*stagger,.22*w-.26*c+.15*pace,.03*pace,0,0,0],
        [.035*sway+(m.art==='goblin'?2.03*c+.77*w:-.18*c),0,.04*breath,0,0,0],
        [.056*sway,.045*sway,-.036*sway,0,0,0],
        [-.058*breath-.18*c-.21*Math.abs(pace),.07*sway,0,0,0,0],
        [-1.72*w-1.09*c+.55*pace+.049*sway,.67*c,-.39*w+.26*c,.074*c,.15*c,.12*w+.06*c],
        [-.20*w+.21*c-.53*pace-.043*breath,-.14*c,.11*w,0,.04*w,0],
        [pace,0,0,0,0,Math.max(0,-pace)*.09],[-pace,0,0,0,0,Math.max(0,pace)*.09],
        [Math.max(0,-pace)*.62,0,0,0,0,0],[Math.max(0,pace)*.62,0,0,0,0,0]
      ]};
    const joints=config.joints;
    if(slam){
      // Pull the whole torso back, raise both arms and drive down.
      joints[1][0]+=-.26*w+.38*c;
      joints[5][0]+=-.86*w+.84*c;
      joints[6][0]+=-1.64*w-.39*c;
      joints[2][0]+=.49*w+.68*c;
      joints[1][4]+=.19*c;
    }else if(cast){
      joints[1][0]-=.15*w;
      joints[5][0]=-2.12*w-1.34*c;
      joints[6][0]=-2.17*w-1.52*c;
      joints[6][2]=.52*w;
      joints[5][4]+=.26*c;
      joints[6][4]+=.27*c;
    }else if(sweep){
      joints[1][1]+=.62*w-.59*c;
      joints[5][1]+=-.85*w+.28*c;
      joints[5][4]+=.13*c;
      joints[6][2]+=.45*c;
    }
    if(!still&&m.stagger)joints[1][0]-=.46*clamp(m.stagger/.4);
    return config;
  }
  function matrix([a,b,c,x,y,z],[px,py,pz],parent){
    const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b),cc=cos(c),sc=sin(c);
    // Right, forward and up. Positive pitch tips the torso forward.
    const r=[cb*cc+sb*sa*sc,sb*ca,cb*sc-sb*sa*cc,0,
      -sb*cc+cb*sa*sc,cb*ca,-sb*sc-cb*sa*cc,0,-ca*sc,sa,ca*cc,0];
    r[3]=px+x-r[0]*px-r[1]*py-r[2]*pz;
    r[7]=py+y-r[4]*px-r[5]*py-r[6]*pz;
    r[11]=pz+z-r[8]*px-r[9]*py-r[10]*pz;
    if(!parent)return r;
    const out=[];
    for(let i=0;i<12;i+=4)for(let j=0;j<4;j++)
      out.push(parent[i]*r[j]+parent[i+1]*r[j+4]+parent[i+2]*r[j+8]+(j===3?parent[i+3]:0));
    return out;
  }
  function draw(m,z,time,quiet,yaw,low=false){
    const key=m.art;
    if(!Object.hasOwn(catalog,key))return null;
    const id=key+(low?'-low':'');
    let model=cache.get(id);
    if(!model){model=sculpt(key,low);cache.set(id,model)}
    const {vertices:v,indices:tri,bones,pivots}=model;
    let buf=actors.get(m);
    if(!buf||buf.model!==model){
      const stream=new Float32Array(8*tri.length);
      buf={model,points:new Float32Array(3*bones.length),stream,
        batch:{key,data:stream.subarray(0,model.split*8)},
        rear:{key:'mantles',data:stream.subarray(model.split*8)}};
      actors.set(m,buf);
    }
    const {batch,points,rear}=buf;
    if(batch.settled)return [batch,rear];
    const {joints,fall,hit,lift}=pose(m,time,quiet);
    if(fall){
      // Let the limbs settle independently as the torso rolls onto its side.
      joints[0][1]=-.43*fall;joints[5][2]=-.88*fall;joints[6][2]=.69*fall;
      joints[7][2]=-.22*fall;joints[8][2]=.19*fall;
      joints[7][0]=.29*fall;joints[8][0]=.23*fall;
      joints[9][0]=.28*fall;joints[10][0]=.24*fall;
      joints[4][4]=.103*fall;joints[0][4]=-.07*fall;
      yaw+=fall*1.05;
    }
    const transforms=[];
    for(const i of [1,0,3,4,5,6,2,7,8,9,10]){
      const parent=[1,-1,5,0,1,1,1,-1,-1,7,8][i];
      transforms[i]=matrix(joints[i],pivots[i],transforms[parent]);
    }
    const size=(m.size||m.h)*.94,cs=cos(yaw),sn=sin(yaw),cf=cos(fall*PI/2),sf=sin(fall*PI/2);
    let floor=Infinity;
    for(let j=0,i=0,k=0;j<bones.length;j++,i+=6,k+=3){
      const b=transforms[bones[j]],u=v[i],f=v[i+1],w=v[i+2];
      const x=-(b[0]*u+b[1]*f+b[2]*w+b[3]);
      const y=b[4]*u+b[5]*f+b[6]*w+b[7],h=b[8]*u+b[9]*f+b[10]*w+b[11]+lift;
      const d=y*cf-(h-.32)*sf;
      points[k]=m.x+size*(cs*x+sn*d);
      points[k+1]=m.y+size*(sn*x-cs*d);
      points[k+2]=z+size*(h*cf+y*sf*(1-.31*fall));
      floor=Math.min(floor,points[k+2]);
    }
    const raise=z-floor;
    const out=buf.stream,r=(m.spirit ? .84:1)+.55*hit,g=(m.spirit ? .93:1)*(1-.54*hit),b=(m.spirit?1.02:1)*(1-.7*hit);
    for(let i=0,k=0;i<tri.length;i++){
      const idx=tri[i],p=3*idx,q=6*idx,tone=v[q+5];
      out[k++]=points[p];out[k++]=points[p+1];out[k++]=points[p+2]+raise;
      out[k++]=v[q+3];out[k++]=v[q+4];
      out[k++]=r*tone;out[k++]=g*tone;out[k++]=b*tone;
    }
    rear.settled=batch.settled=fall===1;
    return [batch,rear];
  }
  root.MacarFigures={catalog,sculpt,pose,draw};
})(globalThis);
