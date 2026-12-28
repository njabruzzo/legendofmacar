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
  // Optional models use the original atlas and stay out of the Hybrid roster.
  const prototypeCatalog={elf:[360,378,206,11,369,93,169,124,186]};
  const cache=new Map(),actors=new WeakMap();
  const fallDuration=.76;
  // The sculpt ring angles depend only on the detail count, not on the
  // character or section. Share their exact samples across all model builds.
  const ringSamples=new Map();
  function sampleRing(count){
    let samples=ringSamples.get(count);
    if(!samples){
      samples=Array.from({length:count+1},(_,i)=>{
        const angle=PI*(i/count-.5),nx=sin(angle),f=cos(angle);
        return {nx,f,fold:sin(nx*19)*8};
      });
      ringSamples.set(count,samples);
    }
    return samples;
  }
  // Parent-before-child traversal is invariant across all model poses.
  const jointOrder=[1,0,3,4,5,6,2,7,8,9,10],jointParents=[1,-1,5,0,1,1,1,-1,-1,7,8];
  function sculpt(art,low,heroWeapon){
    const [W,H,X,top,sole,neck,waist,gripX,gripY]=catalog[art]||prototypeCatalog[art];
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
    function shape(bone,rows,n=8,metal){
      const count=low?Math.max(3,n>>1):n,samples=sampleRing(count);
      const boneId=Object.keys(pivots).indexOf(bone);
      if(boneId<0)throw Error('Unknown joint '+bone);
      const crest=art==='elf'?5:Object.keys(catalog).indexOf(art);
      const tile=metal??(art==='elf'&&(bone==='head'||bone==='braid')?12:({head:[12,8,2,10,13,15,13,13][crest],body:9,tool:10,cape:crest,
        arm:14,off:14,braid:crest<2?12:13,left:9,right:9,shin:8,boot:8})[bone]);
      const gap=rows.at(-1)[0]-rows[0][0]||1;
      const material=(s,t)=>[(tile%4+.025+.95*s)*W/4,(Math.floor(tile/4)+.025+.95*t)*H/4];
      const vertex=(x,y,d,s,t,shade)=>{
        vertices.push((x-X)*scale,d*scale,(sole-y)*scale,clamp(s/W),clamp(t/H),shade);
        bones.push(boneId);return bones.length-1;
      };
      for(let side=1;side>=-1;side-=2){
        // The rear and top caps use the shared clothing atlas.
        // The drow painting overlaps the cloak with the sword and guard.
        // Use the same cloth on both sides to avoid an extra painted weapon.
        const painted=metal==null&&side===1&&!(art==='elf'&&bone==='cape');
        const indices=painted?front:back;
        let last;
        for(let k=0;k<rows.length;k++){
          const [y,l,r,depth,center=0]=rows[k],ring=[];
          for(let i=0;i<=count;i++){
            const {nx,f,fold:crease}=samples[i],x=(l+r+(r-l)*nx)*.5;
            const fold=bone==='cape'?crease:0;
            const d=center+side*f*depth+fold;
            const shade=side===1 ? .66+.37*f-.08*nx:.73+.31*f-.12*nx+fold*.011;
            const [s,t]=painted?[x,y]:material(.5+nx*.5,(y-rows[0][0])/gap);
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
              const {nx,f,fold:crease}=samples[i];
              const fold=bone==='cape'?crease:0;
              const border=vertex((l+r+(r-l)*nx)/2,y,center+side*f*depth+fold,
                ...material(.5+.49*nx,.5+.49*side*f),shade);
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
      if(heroWeapon===undefined)cloak(104,67,432,443);
      else {
        // Keep the embroidered hem clear of the boots. Solid pieces use the
        // steel and chased gold tiles on both faces, including their rims.
        cloak(110,129,401,383);
        shape('head',[[14,249,281,16],[25,221,309,46],[51,200,330,68],
          [80,193,337,76],[103,194,336,77]],14,10);
        shape('head',[[78,192,338,78],[84,189,341,81],[99,189,341,81],
          [104,193,337,78]],14,11);
        shape('head',[[7,260,270,8],[16,242,288,24],[25,237,293,31]],8,11);
        for(const side of [-1,1]){
          const arm=side<0?'arm':'off',x=X+side*121;
          shape(arm,[[123,x-21,x+21,29,-8],[142,x-50,x+50,57,-8],
            [170,x-61,x+61,72,-8],[199,x-58,x+58,70,-8]],10,10);
          shape(arm,[[188,x-62,x+62,74,-8],[201,x-60,x+60,73,-8],
            [207,x-55,x+55,68,-8]],10,11);
        }
      }
      legs(191,346,348,176,362,48);body(152,377,111,404);
      limb('arm',167,146,113,295,43,22);fist(143,258);
      limb('off',379,137,415,286,41,21);limb('off',413,246,412,341,39,32);fist(414,339,'off',69,39);
      oval('off',370,174,61,48,23,59);
      oval('head',263,51,39,31,4,36);face(263,117);beard(270,139,355,53);
      oval('head',265,73,54,19,68,27);
      oval('body',276,287,29,29,143,16);
      if(heroWeapon){
        // The companion painting faces the viewer. Give the player's maul
        // a solid steel head and gold collars visible from the other side.
        shape('tool',[[109,132,158,13,91],[350,132,158,13,91]],6,8);
        for(const y of [152,179,331])
          shape('tool',[[y,127,163,18,91],[y+13,127,163,18,91]],6,11);
        shape('tool',[[52,76,214,30,91],[64,65,225,44,91],
          [134,65,225,44,91],[146,76,214,30,91]],10,10);
        for(const x of [94,196])
          shape('tool',[[50,x-9,x+9,30,91],[63,x-9,x+9,45,91],
            [135,x-9,x+9,45,91],[148,x-9,x+9,30,91]],8,11);
      }else if(heroWeapon===undefined){
        shape('tool',[[93,99,131,21,91],[187,112,147,18,92],[425,155,183,17,93]]);
        shape('tool',[[88,95,118,23,98],[103,84,167,36,98],[126,48,174,47,98],
          [168,50,181,47,98],[189,66,126,32,99],[197,78,108,19,99]]);
      }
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
    if(art==='elf'){
      // A high, narrow waist and staggered greaves follow the drow painting.
      // The spell hand is already raised, with the sword hanging at the hip.
      joint('arm',149,101,29);joint('off',257,112,26);
      joint('left',173,196);joint('right',242,196);
      joint('shin',159,271,18);joint('boot',272,267,5);
      shape('cape',[[111,139,259,22,-28],[175,96,280,26,-54],
        [216,25,325,33,-63],[251,14,339,29,-66],[276,42,327,14,-64]],10);
      limb('left',175,191,166,272,32,7);
      limb('right',237,191,275,266,28,-18);
      shape('shin',[[253,143,192,27,22],[280,127,176,26,33],
        [323,111,147,22,43],[349,96,144,41,60],[369,98,143,42,60]]);
      shape('boot',[[248,245,295,25],[269,256,291,23],[312,254,284,19],
        [333,265,312,32,11],[345,262,319,37,13]]);
      shape('body',[[81,173,244,32],[112,149,270,61],[156,165,256,50],
        [185,158,254,53],[218,129,270,56],[242,144,262,44]],10);
      shape('body',[[159,209,249,16,52],[207,214,241,21,72],[284,217,252,14,78],[315,218,253,9,79]],6);
      limb('arm',157,82,137,153,29,29);
      oval('arm',152,94,42,29,40,43);
      limb('arm',144,132,121,184,20,61);fist(124,186,'arm',91,20);
      limb('off',254,95,279,143,24,11);
      shape('off',[[91,278,310,21,76],[117,265,316,27,55],[143,255,293,20,43]]);
      shape('off',[[65,292,302,7,83],[91,285,318,17,91],
        [105,276,334,21,85],[122,279,310,17,75]],6);
      shape('head',[[12,207,217,11],[29,181,231,33,15],[56,179,233,42,23],
        [79,188,228,36,30],[94,201,218,24,36]],10);
      for(const [x,s] of [[180,-1],[231,1]]){
        shape('head',[[32,x+s*19-2,x+s*19+2,2,25],[53,x-8,x+8,9,25],[62,x-5,x+5,6,25]],5);
      }
      shape('braid',[[34,168,197,13,10],[49,131,194,24,6],[72,82,146,21,-8],
        [99,70,114,10,-21],[114,60,77,4,-22]],6);
      shape('tool',[[174,137,150,9,89],[198,87,152,13,95],[220,85,151,10,100]],6);
      shape('tool',[[205,109,137,13,97],[243,81,114,12,109],
        [298,49,78,9,130],[363,17,20,2,145]],6);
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
    // Use the centre of the striking end, halfway down the outer
    // section of the prop, so the contact light follows its animation.
    let outer=0,marker=0;
    for(let i=0;i<bones.length;i++)if(bones[i]===2){
      const span=Math.abs(vertices[i*6+2]-pivots.tool[2]);
      if(span>outer){outer=span;marker=i;}
    }
    // The three common melee enemies have curved or broad striking heads.
    // Select an authored point on their painted blade's section instead
    // of interpolating toward an arbitrary vertically distant mesh vertex.
    // The coordinates are actual section centres from the tool profiles above.
    const strikeSection={goblin:[90,11,87],orc:[76,352,105],duergar:[94.5,357,134]}[art];
    const contact=strikeSection?
      [(strikeSection[0]-X)*scale,strikeSection[2]*scale,(sole-strikeSection[1])*scale]:
      pivots.tool.map((coord,j)=>coord*.43+vertices[6*marker+j]*.57);
    const palm=art==='elf'?[(301-X)*scale,111*scale,(sole-95)*scale]:null;
    return {contact,palm,vertices:new Float32Array(vertices),bones:new Uint8Array(bones),
      split:front.length,indices:new Uint16Array([...front,...back]),pivots:Object.values(pivots)};
  }
  // Settled poses in the collapse room. Angles are in radians. The
  // carried tools follow the hand joints, including during a spirit rise.
  // Face, weapon arm, free arm, left and right hip, bent knee, neck depth.
  const burial={
    pordoom:[.38, .47,-.13, .25,-.06, .28,-.006],
    fendur: [-.32,-.10,-.34, .02,-.29,-.24,-.037],
    orbo:   [.27, .13,-.31, .34,-.09,-.35,-.052],
    talpor: [-.48, .22,-.55, .04,-.21, .19,-.113]
  };
  function fallenKin(joints,rest,fall){
    const [face,weapon,free,left,right,bend,neck]=rest;
    joints[0][1]=face*fall;
    joints[4][4]=.078*fall;
    joints[0][4]=neck*fall;
    joints[3][1]=-.45*face*fall;
    joints[5][2]=weapon*fall;
    joints[6][2]=free*fall;
    joints[5][0]=-.47*fall;
    joints[6][0]=-.49*fall;
    joints[5][4]=-.08*fall;joints[6][4]=-.07*fall;
    joints[7][2]=left*fall;
    joints[8][2]=right*fall;
    for(const i of [7,8]){
      const knee=(i===7?Math.max(0,bend):Math.max(0,-bend));
      joints[i][0]=(-.26+knee)*fall;
      joints[i][4]=-.049*fall;
      joints[i+2][0]=(-.18-1.75*knee)*fall;
      joints[i+2][1]=(i===7?-.39:.32)*fall;
    }
  }
  // Compose rigid transforms once per joint. Frame updates touch only indexed
  // positions. The actor owns its streaming buffer and the model is shared.
  function pose(m,time,quiet,heroWeapon){
    const rising=m.risingAt!=null,dead=m.fallenAt!=null||rising,phase=(m.phase||0)+time*2.27;
    const smooth=t=>{const q=clamp(t);return q*q*(3-2*q)};
    const fall=rising?(quiet?0:1-smooth((time-m.risingAt)/(m.riseDuration||1.4))):
      dead?(quiet?1:smooth((time-m.fallenAt)/fallDuration)):0;
    const still=quiet||dead;
    const wind=!still&&m.wind>0?clamp(1-m.wind/(m.duration||.58)):0;
    const recovery=!still&&m.recovery>0?clamp(m.recovery/.46):0;
    const spent=1-recovery,slam=m.attack==='Slam',cast=m.attack==='Cast',sweep=m.attack==='Sweep';
    const parried=m.outcome==='parry',stopped=parried||m.outcome==='block'||m.outcome==='ward';
    const missed=m.outcome==='miss'||m.outcome==='dodge';
    // Gather, hold for recognition, then release with the hips leading.
    // Recovery starts on the same pose as contact. The blade rebounds from
    // a guard or carries on past the target if the player stepped clear.
    const load=smooth(wind/.54),release=smooth((wind-.67)/.33);
    const w=load*(1-release);
    const follow=missed?smooth(spent/.34)*smooth(recovery/.66):0;
    const c=release+(stopped?smooth(1-spent/.48):smooth(recovery/.84));
    const bounce=stopped?smooth(spent/.31)*smooth(recovery/.69)*(parried?1:.42):0;
    const stagger=still?0:smooth((m.stagger||0)/.39)*(parried?smooth(spent/.24):1);
    const hit=dead?0:clamp((m.flash||0)/.32);
    const flinch=still?0:smooth((1-hit)/.22)*smooth(hit/.78);
    const twist=flinch*(m.hitSide||.45);
    const gait=still||!m.walking?0:(m.travelled||0)*6.2;
    const strideWave=sin(gait)*(m.mode==='chase' ? .53:.36);
    const pace=strideWave*(m.moveForward??1);
    const sidePace=strideWave*(m.moveSide||0);
    // Keep the support foot on the same gait phase while steering. A
    // diagonal reversal of the dominant axis must not swap knees mid-step.
    const step=strideWave*Math.min(1,Math.hypot(m.moveForward??1,m.moveSide||0));
    const leftStep=Math.max(0,-step),rightStep=Math.max(0,step);
    const breath=still?0:sin(phase),sway=still?0:sin(phase*.62);
    const plant=cast?0:smooth((wind-.51)/.42)+smooth(recovery/.8);
    const stride=smooth((wind-.51)/.42);
    const stepLift=.068*(sin(stride*PI)+sin(smooth(recovery/.8)*PI))*(cast?0:1);
    const torso=(slam?.27:.15)*w-(slam?.26:.11)*c+.22*stagger+.2*flinch-.14*follow;
    const turn=(sweep?.53:.22)*w-(sweep?.48:.19)*c+.13*pace+.34*twist+.23*bounce-.26*follow;
    const config={fall,hit,lift:0,
      // Pitch, heading, roll, then local translation. The chest leans
      // forward on negative pitch, and a hanging arm lifts on positive.
      joints:[
        [.038*sway-torso*.64+.09*flinch,.1*sway-turn*.66,-.031*breath-.17*twist,0,0,0],
        [torso+.016*breath,turn,.035*pace-.1*w+.075*c+.16*twist,
          -.048*w+.041*c+.065*twist,-.052*w+.104*plant-.074*flinch-.044*stagger,
          breath*.007-.047*w-.052*c-.04*stagger-.026*follow],
        [.035*sway,0,.04*breath,0,0,0],
        [.056*sway-.21*c+.16*bounce,.045*sway,-.036*sway-.11*twist,0,0,0],
        [-.058*breath+.19*plant+.18*Math.abs(pace),.07*sway-.19*turn,0,0,0,0],
        [1.22*w+.81*c-.52*pace+.049*sway+.81*bounce+.17*flinch-.25*follow,
          -.38*w+.55*c-.29*bounce+.51*follow,.57*w-.12*c+.64*bounce+.25*stagger,0,0,0],
        [.68*w-.25*c+.52*pace-.043*breath+.26*bounce,-.18*w,-.16*w-.32*c-.32*stagger,0,0,0],
        [pace+.39*plant,0,-sidePace,0,0,leftStep*.08+stepLift],
        [-pace-.12*w,0,sidePace,0,0,rightStep*.08],
        [-leftStep*.55-.24*plant,0,0,0,0,0],
        [-rightStep*.55+.09*w,0,0,0,0,0]
      ]};
    const joints=config.joints;
    const upright=m.art==='goblin'||m.art==='pordoom'||m.art==='macar';
    // Reverse the wrist for tools sculpted facing up at rest.
    joints[2][0]+=upright?-1.61*w-2.05*c:.98*w+.33*c;
    joints[2][2]+=upright?-.55*w+.46*c:.27*w-.36*c;
    if(slam){
      joints[5][0]+=.16*w;
      joints[5][1]+=.29*c;
      joints[6][0]+=-.51*w+.54*c;
      joints[2][0]+=.27*w-.29*c;
      joints[2][1]+=.95*w;
      if(m.art==='orc'&&(w||c||plant)){
        // Raise the striking arm to bring the cleaver through the guard.
        joints[5][0]+=.36*c;
        joints[5][1]-=.25*c;
        joints[2][0]+=.1*c;
        // Deflect a guarded chop away from the camera during the rebound.
        if(!parried)joints[2][2]-=1.15*bounce;
        // Brace the rear boot. Counter-rotate the lead shin and lower the
        // hip by the knee's vertical arc so the sole lands flat on contact.
        const pitch=.56*plant;
        joints[8][0]=-pace;
        joints[10][0]=-rightStep*.55;
        joints[7][0]=pace+pitch;
        joints[9][0]=-leftStep*.55-pitch;
        // The orc sculpt places the knee 107 px down and 13 px forward
        // of the hip on a 439 px figure.
        joints[7][5]-=(107*(1-cos(pitch))+13*sin(pitch))/439;
      }
    }else if(cast&&m.art==='elf'){
      // Gather at the shoulder and extend the open hand on release.
      joints[5][0]=.18*w+.11*c-.35*pace;
      joints[5][1]=-.13*w+.18*c;
      joints[5][2]=.18*w-.11*c;
      joints[2][0]=.14*w+.23*c;
      joints[6][0]=.77*w+.14*c;
      joints[6][1]=-.19*w+.28*c;
      joints[6][4]=.02*w+.15*c;
    }else if(cast){
      joints[5][0]=1.76*w+1.14*c;
      joints[6][0]=1.85*w+1.22*c;
      joints[6][2]=-.42*w;
      joints[2][0]=-1.48*w-.75*c;
    }else if(sweep){
      joints[5][1]+=-.3*w+.39*c;
      joints[5][2]+=.22*w-.27*c;
      joints[6][2]-=.31*c;
    }
    if(heroWeapon){
      // Keep the striking head outside the right shoulder at contact.
      // A cross-body finish would hide it behind the cape in chase view.
      joints[5][1]-=.82*c;
      joints[5][2]+=.24*c;
      joints[2][2]-=.95*c+.33;
      joints[2][0]+=.4*c;
    }
    return config;
  }
  function matrix([a,b,c,x,y,z],[px,py,pz],parent,out,scratch){
    const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b),cc=cos(c),sc=sin(c);
    // Right, forward and up. Positive pitch tips the torso forward.
    const r=parent?scratch:out;
    r[0]=cb*cc+sb*sa*sc;r[1]=sb*ca;r[2]=cb*sc-sb*sa*cc;
    r[4]=-sb*cc+cb*sa*sc;r[5]=cb*ca;r[6]=-sb*sc-cb*sa*cc;
    r[8]=-ca*sc;r[9]=sa;r[10]=ca*cc;
    r[3]=px+x-r[0]*px-r[1]*py-r[2]*pz;
    r[7]=py+y-r[4]*px-r[5]*py-r[6]*pz;
    r[11]=pz+z-r[8]*px-r[9]*py-r[10]*pz;
    if(!parent)return;
    for(let i=0;i<12;i+=4)for(let j=0;j<4;j++)
      out[i+j]=parent[i]*r[j]+parent[i+1]*r[j+4]+parent[i+2]*r[j+8]+(j===3?parent[i+3]:0);
  }
  // The eye belongs to the save. Keep pose and streaming buffers separate
  // from it and from Macar's spirit miniature.
  const heroes=new WeakMap();
  function hero(g,z,quiet,low=false,size=1.48){
    const {p,timers}=g;
    // The final altar smash begins at contact, outside combat recovery.
    const swing=timers.swing>0?(g.swingKind==='rune'?0:timers.swing):timers.rite;
    const armed=swing>0;
    let rigs=heroes.get(g);
    if(!rigs){
      rigs={idle:{art:'macar'},strike:{art:'macar',attack:'Slam'}};
      heroes.set(g,rigs);
    }
    const m=armed?rigs.strike:rigs.idle;
    m.x=p.x;m.y=p.y;m.size=size;
    m.walking=g.bob>0;m.moveForward=g.bob||0;
    m.travelled=(g.pace||0)*PI/(1.33*6.2);
    m.mode=g.running?'chase':'walk';
    m.sneak=g.sneak;
    m.guard=g.guardPose||0;
    m.wind=m.recovery=0;
    if(armed){
      const {duration,contact}=(root.MacarMaul||require('./Maul')).timing;
      const remaining=duration-contact;
      m.duration=contact;
      if(swing>remaining)m.wind=swing-remaining;
      else m.recovery=.46*swing/remaining;
    }
    return draw(m,z,g.time,quiet,p.yaw,low,armed);
  }
  function matchesSettled(buf,m,z,time,quiet,yaw){
    const settled=buf.settledAt;
    return buf.batch.settled&&m.fallenAt!=null&&m.risingAt==null&&settled&&
      (quiet||time-m.fallenAt>=fallDuration)&&
      settled.x===m.x&&settled.y===m.y&&settled.z===z&&settled.yaw===yaw&&
      settled.size===(m.size||m.h)&&settled.spirit===m.spirit&&settled.fallenAt===m.fallenAt&&
      settled.burialYaw===m.burialYaw;
  }
  // Borrow only the already-rendered, fully settled entrance detail.
  // Snapshot the stream: later renderer updates must not mutate aim geometry.
  function settledKinBuffer(m,z,time,yaw,low){
    if(root.MacarFigures.draw!==draw||!Number.isFinite(m.burialYaw))return null;
    const buf=actors.get(m);
    if(!buf||buf.model!==cache.get(m.art+(low?'-low':''))||
      !matchesSettled(buf,m,z,time,true,yaw))return null;
    return buf;
  }
  function copySettledKin(m,z,time,yaw,low){
    const buf=settledKinBuffer(m,z,time,yaw,low);
    return buf?[{data:buf.batch.data.slice()},{data:buf.rear.data.slice()}]:null;
  }
  // Derive a conservative settled box from unique transformed vertices.
  // Avoid allocating and scanning the expanded render stream on cold misses.
  function settledKinBounds(m,z,time,yaw,low){
    const buf=settledKinBuffer(m,z,time,yaw,low);
    if(!buf)return null;
    const settled=buf.settledAt;
    if(settled.bounds!==undefined)return settled.bounds;
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    const points=buf.points,length=points.length,raise=settled.raise;
    for(let i=0;i<length;i+=3){
      const x=points[i],y=points[i+1],z=Math.fround(points[i+2]+raise);
      if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z))
        return settled.bounds=null;
      if(x<lo[0])lo[0]=x;if(x>hi[0])hi[0]=x;
      if(y<lo[1])lo[1]=y;if(y>hi[1])hi[1]=y;
      if(z<lo[2])lo[2]=z;if(z>hi[2])hi[2]=z;
    }
    if(lo[0]!==Infinity)for(let axis=0;axis<3;axis++){
      const pad=1e-6*Math.max(1,Math.abs(lo[axis]),Math.abs(hi[axis]));
      lo[axis]-=pad;hi[axis]+=pad;
    }
    return settled.bounds={lo,hi};
  }
  function draw(m,z,time,quiet,yaw,low=false,heroWeapon){
    const key=m.art;
    if(!Object.hasOwn(catalog,key)&&!Object.hasOwn(prototypeCatalog,key)){
      // A sprite fallback has no articulated contact or current mesh.
      actors.delete(m);
      return null;
    }
    const id=key+(low?'-low':'')+(heroWeapon===undefined?'':heroWeapon?'-swing':'-hero');
    let model=cache.get(id);
    if(!model){model=sculpt(key,low,heroWeapon);cache.set(id,model)}
    const {vertices:v,indices:tri,bones,pivots}=model;
    let buf=actors.get(m);
    if(!buf||buf.model!==model){
      const stream=new Float32Array(8*tri.length);
      // UVs are immutable for this model and detail level. Initialize them
      // once with the stream, not on every hit flash or spirit tint change.
      for(let i=0,k=0;i<tri.length;i++,k+=8){
        const q=6*tri[i];
        stream[k+3]=v[q+3];stream[k+4]=v[q+4];
      }
      buf={model,points:new Float32Array(3*bones.length),stream,
        transforms:jointOrder.map(()=>new Float64Array(12)),scratch:new Float64Array(12),
        batch:{key,data:stream.subarray(0,model.split*8)},
        rear:{key:'mantles',data:stream.subarray(model.split*8)}};
      actors.set(m,buf);
    }
    const {batch,points,rear}=buf;
    // Static living figures in reduced motion need no joint transforms
    // until their position, scale, direction or tint changes. Leave casts,
    // contact poses, falls and recruit awakenings on the full update path.
    const fixed=quiet&&heroWeapon===undefined&&m.fallenAt==null&&m.risingAt==null&&!m.wind&&!m.recovery;
    const cached=buf.quietAt;
    if(fixed&&cached&&cached.x===m.x&&cached.y===m.y&&cached.z===z&&
      cached.yaw===yaw&&cached.size===(m.size||m.h)&&cached.spirit===m.spirit&&
      cached.hit===clamp((m.flash||0)/.32))return [batch,rear];
    // A settled corpse can be reused only at the same world transform.
    // A revival or restored actor must never inherit a frozen corpse mesh.
    // Reduced motion settles immediately; normal motion may still be mid-fall.
    if(matchesSettled(buf,m,z,time,quiet,yaw))return [batch,rear];
    const baseYaw=yaw;
    const {joints,fall,hit,lift}=pose(m,time,quiet,heroWeapon);
    if(heroWeapon===false){
      // Relax the painted grip at his hip. Both empty gauntlets rise to
      // guard, independently of the maul's strike and follow-through.
      joints[5][0]+=-.46+1.43*m.guard;
      joints[5][2]+=.19-.33*m.guard;
      joints[6][0]+=-.28+1.38*m.guard;
      joints[6][2]+=.2*m.guard;
    }
    if(heroWeapon!==undefined&&m.sneak){
      // Bend at the hips and knees, leaving the sole correction below to
      // seat the supporting boot on the current floor.
      joints[1][0]-=.45;
      joints[1][5]-=.124;
      joints[0][0]+=.33;
      joints[4][0]+=.36;
      for(const i of [7,8])joints[i][0]+=.86;
      for(const i of [9,10])joints[i][0]-=1.49;
    }
    const rest=fall&&Number.isFinite(m.burialYaw)&&burial[m.art];
    if(rest){
      fallenKin(joints,rest,fall);
      yaw+=(m.burialYaw-yaw)*fall;
    }else if(fall){
      // Let the limbs settle independently as the torso rolls onto its side.
      joints[0][1]=-.43*fall;joints[5][2]=-.88*fall;joints[6][2]=.69*fall;
      joints[7][2]=-.22*fall;joints[8][2]=.19*fall;
      joints[7][0]=.29*fall;joints[8][0]=.23*fall;
      joints[9][0]=.28*fall;joints[10][0]=.24*fall;
      joints[4][4]=.103*fall;joints[0][4]=-.07*fall;
      yaw+=fall*1.05;
    }
    // Reuse the actor's joint matrices instead of allocating on every pose.
    const {transforms,scratch}=buf;
    for(const i of jointOrder){
      const parent=jointParents[i];
      matrix(joints[i],pivots[i],transforms[parent],transforms[i],scratch);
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
      if(heroWeapon===undefined||bones[j]>=9)floor=Math.min(floor,points[k+2]);
    }
    // Seat cloak folds and heels on the same plane as the back of the
    // helmet. Relax this small compression as the spirit stands.
    if(rest){
      const settle=size*.032*fall;
      for(let i=2;i<points.length;i+=3)points[i]=Math.max(floor,points[i]-settle);
    }
    const raise=z-floor;
    const palm=m.casting&&m.wind&&model.palm;
    // Contacts belong to the current pose, not a previous attack or cast.
    buf.contact=undefined;
    if(m.fallenAt==null&&m.risingAt==null&&(palm||m.recovery&&!m.casting)){
      const b=transforms[palm?6:2],[u,f,w]=palm||model.contact;
      const x=-(b[0]*u+b[1]*f+b[2]*w+b[3]),y=b[4]*u+b[5]*f+b[6]*w+b[7];
      const h=b[8]*u+b[9]*f+b[10]*w+b[11]+lift;
      buf.contact={x:m.x+size*(cs*x+sn*y),y:m.y+size*(sn*x-cs*y),z:z+raise+size*h};
    }
    const out=buf.stream;
    // A moving actor only needs positions refreshed unless its hit flash
    // or spirit tint changes. UVs were initialized with the stream.
    const shade=buf.hit!==hit||buf.spirit!==m.spirit;
    const r=(m.spirit ? .84:1)+.55*hit,g=(m.spirit ? .93:1)*(1-.54*hit),b=(m.spirit?1.02:1)*(1-.7*hit);
    for(let i=0,k=0;i<tri.length;i++,k+=8){
      const idx=tri[i],p=3*idx;
      out[k]=points[p];out[k+1]=points[p+1];out[k+2]=points[p+2]+raise;
      if(shade){
        const q=6*idx,tone=v[q+5];
        out[k+5]=r*tone;out[k+6]=g*tone;out[k+7]=b*tone;
      }
    }
    buf.hit=hit;buf.spirit=m.spirit;
    buf.quietAt=fixed?{x:m.x,y:m.y,z,yaw:baseYaw,size:m.size||m.h,spirit:m.spirit,hit}:null;
    rear.revision=batch.revision=(batch.revision||0)+1;
    rear.settled=batch.settled=fall===1&&m.risingAt==null;
    buf.settledAt=batch.settled?{x:m.x,y:m.y,z,yaw:baseYaw,size:m.size||m.h,
      spirit:m.spirit,fallenAt:m.fallenAt,burialYaw:m.burialYaw,raise}:null;
    return [batch,rear];
  }
  root.MacarFigures={catalog,prototypeCatalog,sculpt,pose,draw,copySettledKin,settledKinBounds,hero,contact:m=>actors.get(m)?.contact};
})(globalThis);
