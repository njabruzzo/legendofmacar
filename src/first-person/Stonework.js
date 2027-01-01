/* Mesh builder. UVs repeat in metres on the rough surfaces. Cast metal,
 * tapestries and reliefs have their own fitted UVs. Heights follow the plan. */
(function(root){
  'use strict';
  const {axes,stride,gap,offset,dist,forkAnchor}=root.MacarWorld;
  // Alternating cool faces keep the overlapping shards legible against
  // the torchlight. The broadest glints face the middle of the hall.
  const seamFaces=[
    [.32,1.08,1.08],[.23,.81,.97],[.18,.78,.85],
    [.22,.78,.98],[.12,.44,.68],[.28,1.17,.95]
  ];
  const passageFloor=.83,passageSky=.16;
  function batches(masonry=false){
    const groups=new Map();
    function quad(tex,a,b,c,d,tone=1,u=1,v=1,left=0,base=0,rows=0,transpose=false){
      if(!groups.has(tex))groups.set(tex,[]);
      const out=groups.get(tex);
      const [r,g,b1]=typeof tone==='number'?[tone,tone,tone]:tone;
      function uv(x,y){out.push(transpose?y:x,transpose?x:y,r,g,b1);}
      function add(p,x,y){out.push(p[0],p[1],p[2]);uv(x,y);}
      // Only split broad static surfaces. Shared world-space coordinates keep
      // the baked light continuous over tile boundaries and along ramp edges.
      if(masonry){
        const steps=p=>Math.max(1,Math.ceil(Math.hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2])/.86));
        const w=rows?1:steps(b),h=rows||steps(d);
        if(w*h>1){
          function emit(i,j){
            const s=i/w,t=j/h;
            for(let k=0;k<3;k++)out.push(a[k]+s*(b[k]-a[k])+t*(d[k]-a[k])+s*t*(a[k]-b[k]+c[k]-d[k]));
            uv(left+u*s,base+v*(1-t));
          }
          for(let j=0;j<h;j++)for(let i=0;i<w;i++){
            emit(i,j);emit(i+1,j);emit(i+1,j+1);
            emit(i,j);emit(i+1,j+1);emit(i,j+1);
          }
          return;
        }
      }
      add(a,left,base+v);add(b,left+u,base+v);add(c,left+u,base);
      add(a,left,base+v);add(c,left+u,base);add(d,left,base);
    }
    // Remap CC0 mesh triangles to the local stone, oak and inlaid metal set.
    function model(name,o,z,h,yaw=0,depthScale=1,widthScale=1,tilt=0,heightScale=1){
      const [materials,vertices,faces]=name==='Chest_empty'?openChest():
        name==='Barrel_open'||name==='Barrel_lid'?barrelParts()[name]:MacarModels[name],sn=Math.sin(yaw),cs=Math.cos(yaw);
      const maps={Rock:'basalt',Wood:'oak',Lining:'oak',Cork:'oak',Steel:'iron',DarkSteel:'iron',Gold:'gold'};
      const palette={Rock:[1.28,1.19,1.13],Steel:[1.5,1.48,1.5],DarkSteel:[.71,.68,.57],Wood:[1.28,1.05,.95],
        Lining:[.52,.39,.32],Gold:[1.66,1.22,.72],Bones:[.88,.79,.56],Blue:[.02,.6,1.18],Candle:[1,.79,.6],Black:[.1,.08,.07],
        Ink:[.24,.12,.05],Paper:[1,.89,.69],Cover:[.62,.21,.08],Cork:[.66,.59,.42]};
      // Five flames share a strong amber bake. Leave headroom for the
      // brass facets and let light through the wax nearest each wick.
      const stand=name==='Candelabrum_tall';
      if(stand)palette.Gold=[.94,.86,.62];
      // Bone grain clamps at the edges. Centre the footprint on the tile
      // and allow for the longest diagonal rib (1.16 h from centre).
      if(name==='Bones')maps.Bones='bone';
      const grain=(v,axis)=>axis===2?(v[2]-z)/h:.5+(v[axis]-(axis?o.y:o.x))/(2.4*h);
      const pts=[];
      for(let i=0;i<vertices.length;i+=3){
        const k=h/4096,X=vertices[i],Y=vertices[i+1];
        pts.push([o.x+(X*cs-Y*sn)*k*widthScale,o.y+(Y*cs+X*sn)*k*depthScale,z+(vertices[i+2]*k+tilt*(X*cs-Y*sn)*k)*heightScale]);
      }
      for(let i=0;i<faces.length;i+=4){
        const a=pts[faces[i]],b=pts[faces[i+1]],c=pts[faces[i+2]],m=materials[faces[i+3]],key=maps[m]||'plain';
        if(!groups.has(key))groups.set(key,[]);
        const out=groups.get(key),col=palette[m]||[1,1,1];
        const rx=b[0]-a[0],ry=b[1]-a[1],rz=b[2]-a[2],sx=c[0]-a[0],sy=c[1]-a[1],sz=c[2]-a[2];
        const nx=ry*sz-rz*sy,ny=rz*sx-rx*sz,nz=rx*sy-ry*sx,l=Math.hypot(nx,ny,nz)||1;
        const shade=.74+.39*(nz*.82+ny*.36-nx*.37)/l;
        const i1=Math.abs(nx)>Math.abs(ny)?1:0,i2=Math.abs(nz)>.69*l?1-i1:2;
        for(const v of [a,b,c]){
          if(key==='bone'){
            // Earth stains the low ribs. Exposed ridges bleach to ivory.
            const t=Math.min(1,(v[2]-z)/(.8*h));
            out.push(...v,grain(v,i1),grain(v,i2),shade*(.69+.67*t),shade*(.46+.61*t),shade*(.26+.45*t));
            continue;
          }
          if(stand&&m==='Candle'){
            const centre=(v[0]-o.x)**2+(v[1]-o.y)**2<(.1*h)**2;
            const depth=(centre?.98:.895)-(v[2]-z)/h;
            const glow=Math.max(0,1-Math.max(0,depth)*9);
            out.push(...v,v[i1]/h*.65,v[i2]/h*.65,shade*(.39+.22*glow),shade*(.41+.15*glow),shade*(.36+.08*glow));
            continue;
          }
          out.push(...v,v[i1]/h*.65,v[i2]/h*.65,shade*col[0],shade*col[1],shade*col[2]);
        }
      }
    }
    function finish(){
      return [...groups].map(([key,buf])=>({key,data:new Float32Array(buf)}));
    }
    // Dynamic curved surfaces share the regular batch format. Each corner
    // carries its own UV and reflected light for smooth interpolation.
    function shadedQuad(tex,a,b,c,d){
      if(!groups.has(tex))groups.set(tex,[]);
      const out=groups.get(tex);
      out.push(...a,...b,...c,...a,...c,...d);
    }
    // A pointed cap needs one triangle per facet. Keep its tip centred on the texture.
    function triangle(tex,a,b,tip,[r,g,blue],u,v){
      if(!groups.has(tex))groups.set(tex,[]);
      groups.get(tex).push(a[0],a[1],a[2],0,v,r,g,blue,
        b[0],b[1],b[2],u,v,r,g,blue,tip[0],tip[1],tip[2],u*.5,0,r,g,blue);
    }
    return {quad,triangle,shadedQuad,finish,model};
  }
  // Separate the recessed oak lid from the CC0 barrel once. Extend its
  // octagonal edge down inside the staves so a searched cask has real depth.
  let barrel;
  function barrelParts(){
    if(barrel)return barrel;
    const [materials,original,faces]=MacarModels.Barrel;
    const vertices=original.slice(),shell=[],lid=[],lining=materials.length;
    // Counterclockwise from +X at the top of the boards, below the iron rim.
    const ring=[174,151,120,89,65,88,119,150],bottom=new Map();
    for(const v of ring){
      bottom.set(v,vertices.length/3);
      vertices.push(original[3*v],original[3*v+1],512);
    }
    for(let i=0;i<faces.length;i+=4){
      const [a,b,c,m]=faces.slice(i,i+4);
      if(bottom.has(a)&&bottom.has(b)&&bottom.has(c)){
        lid.push(a,b,c,m);
        shell.push(bottom.get(a),bottom.get(b),bottom.get(c),lining);
      }else shell.push(a,b,c,m);
    }
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length];
      shell.push(a,b,bottom.get(b),lining,a,bottom.get(b),bottom.get(a),lining);
    }
    barrel={Barrel_open:[[...materials,'Lining'],vertices,shell],Barrel_lid:[materials,original,lid]};
    return barrel;
  }
  // The vault mesh has a separate gold pile and a lid already raised 43 degrees.
  // Build its empty, fully opened counterpart once without touching the source.
  let emptyChest;
  function openChest(){
    if(emptyChest)return emptyChest;
    const [materials,original,faces]=MacarModels.Chest_gold;
    const vertices=original.slice(),shell=[];
    for(let i=0;i<faces.length;i+=4){
      const [a,b,c,m]=faces.slice(i,i+4);
      if(materials[m]==='Gold')continue;
      // Only the interior boards meet the recessed floor at row 110.
      const inside=materials[m]==='Wood'&&[a,b,c].some(v=>original[3*v+2]===110);
      shell.push(a,b,c,inside?materials.length:m);
    }
    const angle=38*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
    for(let i=0;i<vertices.length;i+=3){
      const x=vertices[i],z=vertices[i+2];
      // Two rows at the hinge sit below the wooden rim of the box.
      if(z<2310&&!(x===-1077&&z===2073)&&!(x===-999&&z===2146))continue;
      const dx=x+1077,dz=z-2073;
      vertices[i]=-1077+dx*c-dz*s;
      vertices[i+2]=2073+dx*s+dz*c;
    }
    emptyChest=[[...materials,'Lining'],vertices,shell];
    return emptyChest;
  }
  const point=(p,z)=>[p.x,p.y,z];
  // A bronze sounding fork is wedged in the high end of the broken shaft.
  // It stays in place when local supplies run out, unlike the cask seals.
  function soundingFork(quad,item,z){
    const cs=Math.cos(item.angle),sn=Math.sin(item.angle);
    const anchor=forkAnchor(item);
    const point=(u,v,h)=>[anchor.x+item.h*(v*cs-u*sn),
      anchor.y+item.h*(v*sn+u*cs),z+item.h*h];
    const bronze=1.07,edge=1.42,patina=.58,enamel=[.64,1.54,1.72];
    function bar(u,h,r,x,y,w,metal=bronze){
      const end=(a,b,c)=>[[a-c,-c,b],[a+c,-c,b],[a+c,c,b],[a-c,c,b]].map(p=>point(...p));
      const low=end(u,h,r),high=end(x,y,w);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        quad('gold',low[i],low[j],high[j],high[i],i%2?metal:patina,.32,Math.min(1,(y-h)*4),.34,.1);
      }
      quad('gold',...high,edge);
    }
    bar(0,.86,.084,0,1.03,.061);
    bar(0,1.03,.088,0,1.07,.088,edge);
    for(const side of [-1,1]){
      const x=.125*side;
      bar(0,1.06,.04,x,1.17,.038);
      bar(x,1.17,.038,x,1.37,.028);
      bar(x,1.37,.04,x,1.42,.04,enamel);
      bar(x,1.42,.04,x,1.48,.005);
    }
  }
  // Each searchable cask shares the same removable seal batch. Match
  // the eight tapered staves so the inlay stays flush from every approach.
  function supplySeal(quad,item,z){
    const {x,y,h,angle}=item;
    for(let i=0;i<8;i++){
      const a=angle+(i+.5)*Math.PI/4,cs=Math.cos(a),sn=Math.sin(a);
      const at=(u,v)=>{
        const radius=.418-(v-.73)*.24;
        const r=radius*Math.cos(Math.PI/8),s=u*radius*Math.sin(Math.PI/8);
        return [x+h*(r*cs-s*sn),y+h*(r*sn+s*cs),z+h*v];
      };
      // The hall's gold lattice has a central turquoise stone between
      // linked chevrons. Repeat one inset across each stave.
      const tone=.96+.18*sn-.13*cs;
      quad('gold',at(-1,.75),at(1,.75),at(1,.957),at(-1,.957),tone,.56,.31,.22,.345);
    }
  }
  // The north arch is the King's escape route. Set a pair of hourglasses
  // into the jambs, clear of the walking surface and the iron collars.
  function hourglass(quad,pos,u,k){
    const at=(x,h,depth)=>pos(u+x,k-depth,1.92+h);
    const strip=(y0,y1,r0,r1,depth,color,key='plain')=>{
      quad(key,at(-r0,y0,depth),at(r0,y0,depth),at(r1,y1,depth),at(-r1,y1,depth),color);
    };
    strip(-.43,.43,.211,.211,.419,[.44,.38,.34],'iron');
    // Hammered frame with a warm upper edge and a recessed foot.
    for(const side of [-1,1]){
      const light=side===1?[.93,.58,.29]:[.31,.18,.08];
      const x=-side*.211,inner=-side*.19;
      quad('iron',at(x,-.43,.42),at(inner,-.40,.429),at(inner,.40,.429),at(x,.43,.42),light);
      strip(.40*side,.43*side,.19,.211,.429,light,'iron');
      strip(.324*side,.373*side,.177,.177,.432,[1.56,1.21,.77],'gold');
      strip(0,.306*side,.014,.155,.432,[.58,.34,.18]);
      strip(.031*side,.275*side,.009,.112,.438,[.052,.21,.36]);
    }
    const sand=[.84,.58,.36];
    strip(.034,.174,.011,.069,.445,sand);
    strip(-.275,-.194,.112,.012,.445,sand);
    strip(-.20,.04,.008,.008,.445,sand);
    const [x,y,z]=at(0,0,.46);
    return {x,y,z};
  }
  function build(g,defer=false){
    let quad,finish,model;
    const areas=g.world.areas;
    const geometry=[],lights=[],dressing=[],shadows=[],hourglasses=[];
    // Plan the whole floor so lamp order and dressing never depend on the
    // route taken. Expand the expensive triangle buffers only on first sight.
    function section(masonry=true){
      if(!defer)return batches(masonry);
      const commands=[];
      return {
        quad(...args){commands.push(['quad',args]);},
        model(name,{x,y},...args){commands.push(['model',[name,{x,y},...args]]);},
        finish(){
          const out=batches(masonry);
          for(const [op,args] of commands)out[op](...args);
          return out.finish();
        }
      };
    }
    const fire=(p,z,ice=false,h=1)=>{
      lights.push({...p,z,ice,h});
    };
    function panel(tex,p,q,z,t,tone=1,u=1,v=1,offset=0){
      quad(tex,point(p,z),point(q,z),point(q,t),point(p,t),tone,u,v,offset);
    }
    function slab(tex,x,y,z,r,s,h,tone=1,stretch=false,forged=false){
      const a={x:x-r,y:y-s},b={x:x+r,y:y-s},c={x:x+r,y:y+s},d={x:x-r,y:y+s};
      const u=stretch?1:r*.8,v=stretch?1:h*.4,w=stretch?1:s*.8;
      if(forged){
        // Catch light on the worn upper edge and shade the lower return.
        // Split the painted face in place so the inlay stays continuous.
        const rim=h/16;
        function band(lo,hi,shade,base,span){
          quad(tex,point(a,lo),point(b,lo),point(b,hi),point(a,hi),tone*shade,u,span,0,base);
        }
        band(z,z+rim,.46,15/16,1/16);
        band(z+rim,z+h-rim,.82,1/16,14/16);
        band(z+h-rim,z+h,1.45,0,1/16);
      }else panel(tex,a,b,z,z+h,tone*.82,u,v);
      panel(tex,b,c,z,z+h,tone*.69,w,v);
      panel(tex,c,d,z,z+h,tone,u,v);
      panel(tex,d,a,z,z+h,tone*.88,w,v);
      quad(tex,point(a,z+h),point(b,z+h),point(c,z+h),point(d,z+h),tone,u,w);
      quad(tex,point(a,z),point(b,z),point(c,z),point(d,z),tone*.45,u,w);
    }
    // The collapsed south passage is sealed at the original collision
    // plane. Only the low scree spills into the playable room and camera path.
    function caveIn(a){
      const wall=a.y+a.size,z=a.z;
      const at=(x,depth,h)=>[a.x+x,wall+depth,z+h];
      const stone=(x,depth,h,r,angle)=>model('Rock4',{x:a.x+x,y:wall+depth},z+h,r,angle);
      const width=1.37,height=3.76;
      quad('basalt',at(-width,0,0),at(width,0,0),at(width,0,height),at(-width,0,height),.33);
      for(const side of [-1,1]){
        const x=width*side;
        slab('oak',a.x+x,wall+.09,z,.17,.21,height,1.22);
        for(const h of [.28,1.04,2.94,3.47]){
          // Keep the upper left collar five millimetres clear of the broken lintel.
          const depth=side===-1&&h===3.47?.075:.08;
          slab('iron',a.x+x,wall+depth,z+h,.19,.24,.16,1.24,true,true);
        }
      }
      // Fractured timber seen end-on at the break, with a lighter splintered edge.
      function beam(x,y,u,v,d,r,bracing=false){
        const len=Math.hypot(u-x,v-y),dx=(v-y)*r/len,dy=(x-u)*r/len;
        const edge=t=>[at(x-dx,t,y-dy),at(u-dx,t,v-dy),at(u+dx,t,v+dy),at(x+dx,t,y+dy)];
        const front=edge(d),back=edge(d+.24);
        if(bracing){
          // Centre the pair of studs on the diagonal.
          const strip=2*r*1.5/len;
          quad('oak',...front,1.36,1.5,strip,.25,.064-strip/2,0,true);
        }else{
          // Both lintels run from the post to the break. Leave plain wood
          // at the fracture and keep the studs clear of the long post end.
          const long=u>x;
          quad('oak',...front,1.36,len/2,r,long?.68:.137,long?.610:.808,0,true);
        }
        for(let i=0;i<4;i++){
          const j=(i+1)%4;
          quad('oak',front[i],front[j],back[j],back[i],i===1?1.65:.74,1,.32);
        }
      }
      // Stagger the fractured rock faces, keeping the deepest course in shadow.
      for(let row=0;row<5;row++)for(let col=0;col<3;col++){
        const i=3*row+col;
        // Vary the fall line between boulders without changing camera depth.
        const lift=[.09,-.12,.04][col]+.046*Math.sin(i*5);
        // Extend the central stone up to the overhang without widening the pile.
        const heightScale=row===2&&col===1?1.3:1;
        const tilt=.28*Math.cos(i*2.8);
        model('Rock4',{x:a.x+(col-1)*.87+.13*Math.sin(i*7),y:wall+.02*Math.cos(i)},
          z+row*.72-.18+lift,.93+.13*Math.sin(4*i),i*2.4,.12,1,tilt,heightScale);
      }
      beam(-1.64,3.79,.13,3.19,-.16,.18);
      beam(1.6,3.78,.22,3.52,-.15,.18);
      // A returning player may still have the previous world script cached.
      const brace=root.MacarWorld.southBrace;
      if(brace)beam(brace.left,brace.high,brace.right,brace.low,brace.depth,brace.halfWidth,true);
      else beam(-1.29,2.75,.66,.37,-.14,.105,true);
      for(let i=0;i<9;i++)stone((i-4)*.48,-.13-.27*Math.sin(i*1.7),-.08,
        .36+.2*(1+Math.cos(i*2.3)),i*2.1);
      for(let i=0;i<22;i++)stone(2.3*Math.sin(i*2.4),-.48-(i%6)*.29,-.018,
        .065+.036*(i%5),i);
      // The slide split around Macar. Follow each body's own axis so the
      // knees lie under broken stone while the beard and helm stay exposed.
      for(const b of g.kinRemains||[]){
        if(!Number.isFinite(b.burialYaw))continue; // Earlier cached world scripts lack the pose.
        const sn=Math.sin(b.burialYaw),cs=Math.cos(b.burialYaw);
        const side=b.origin%2?1:-1;
        function debris(u,v,r,angle){
          const p={x:b.x+sn*v-cs*u,y:b.y-cs*v-sn*u};
          model('Rock4',p,z-.014,r,angle);
          if(r>.18)shadows.push({...p,z:z+.022,w:r*2.2,h:r*2.1});
        }
        debris(.15*side,.28,.4+.028*b.origin,b.origin);
        debris(-.18*side,.41,.32,2.1*b.origin);
        debris(.39*side,.12,.26,1.1*b.origin);
        for(let i=0;i<8;i++)debris(.54*Math.cos(i*4+b.origin),.3+.4*Math.sin(i*5),
          .07+.035*((i+b.origin)%4),i*2.1);
      }
    }
    function pier(p,z,r,h,tex='ashlar',fancy=true){
      slab(tex,p.x,p.y,z,r*.78,r*.78,h,.93);
      for(const [dz,k,th,key] of [[0,1,.33,'basalt'],[.33,.91,.14,'gold'],[.47,.85,.23,'ashlar'],[h-.6,1,.6,tex],[h-.77,.91,.17,'gold']]){
        slab(key,p.x,p.y,z+dz,r*k,r*k,th,1,key==='gold');
      }
      if(fancy){
        for(let d=0;d<4;d++){
          const at=u=>offset(p,d,u,-r*.79);
          panel('iron',at(-r*.76),at(r*.76),z+1.91,z+1.91+r*1.87,1.14);
          panel('cloth',at(-r*.51),at(r*.51),z+.73,z+1.88,.81);
        }
      }
      shadows.push({...p,z:z+.012,w:r*4.7,h:r*4.7});
    }
    // Seat the six entrance timbers in iron. The sole follows the ramp,
    // while the brass collar sits level around the upright. The back of
    // each shoe ends inside the wall, so only three faces need drawing.
    function postShoe(t,sign,z,slope){
      const at=(u,v,h)=>[t.x-sign*u,t.y+v,z+h];
      function ring(r,h,grade=0){
        return [[-.04,-r],[r,-r],[r,r],[-.04,r]].map(([u,v])=>at(u,v,h-grade*v));
      }
      function band(key,low,high,tone,height){
        for(let i=0;i<3;i++)quad(key,low[i],low[i+1],high[i+1],high[i],i===1?tone:tone*.74,1,height);
      }
      // Only the inner half of the soft contact shadow is on the ramp.
      const shade=(u,v)=>at(u,v,.008-slope*v);
      quad('shade',shade(0,.4),shade(.4,.4),shade(.4,-.4),shade(0,-.4),1,.5,1,.5);
      const foot=ring(.147,.055,slope),ankle=ring(.132,.10,slope);
      const rim=ring(.132,.31),cap=ring(.136,.343);
      band('iron',ring(.147,0,slope),foot,.38,.16);
      band('iron',foot,ankle,1.12,.12);
      band('iron',ankle,rim,.74,.29);
      band('gold',rim,cap,.75,.14);
      band('iron',cap,ring(.113,.36),1.17,.09);
    }
    function corridor(a,d,b){
      const dir=(u,v)=>offset(a,d,u,v),start=a.size,end=stride-b.size;
      const p=(x,y,h)=>point(dir(x,y),a.z+(b.z-a.z)*(y-start)/(end-start)+h);
      const length=end-start,bridge=a.scene==='bridge'||b.scene==='bridge';
      // The Lantern Bridge's worn oak recedes into the rock and its cool
      // exposed rail catches the lantern light, without changing the deck.
      const lanternBridge=bridge&&g.s.n===1&&
        (g.rooms[a.ix].id==='north-cut'||g.rooms[b.ix].id==='north-cut');
      const floor=bridge?'oak':'flag',rock=a.cave||b.cave?'basalt':'ashlar';
      quad(floor,p(-gap,start,0),p(gap,start,0),p(gap,end,0),p(-gap,end,0),
        lanternBridge?[.89,.78,.66]:passageFloor,1,length/3.3);
      quad(rock,p(-gap,start,3.76),p(gap,start,3.76),p(gap,end,3.76),p(-gap,end,3.76),.48,1,length/3.4);
      for(const sign of [-1,1]){
        const x=gap*sign;
        if(bridge){
          // A real, closed rock shaft outside the deck. Only the two
          // ends of the bridge are traversable. The rails follow its grade.
          const outer=sign*4.58,low=-5.1,high=3.76;
          for(const n of [start,end]){
            quad('basalt',p(x,n,low),p(outer,n,low),p(outer,n,high),p(x,n,high),.46,1,3);
          }
          for(const h of [low,high]){
            quad('basalt',p(x,start,h),p(outer,start,h),p(outer,end,h),p(x,end,h),.35,1,length/3);
          }
          // Span the lit shaft in one texture. Let it wrap only below the deck.
          const grain=(high+2)/.98;
          const profile=[[low,0,.29],[-2,.56,.43],[.52,.22,.66],[2.6,.68,.81],[high,0,.54]];
          for(let i=1;i<profile.length;i++){
            const [h0,r0]=profile[i-1],[h1,r1,tone]=profile[i];
            const u=outer-sign*r0,v=outer-sign*r1;
            quad('basalt',p(u,start,h0),p(u,end,h0),p(v,end,h1),p(v,start,h1),
              [tone*.71,tone*.96,tone*1.25],length/grain,(h1-h0)/grain,0,.01+(high-h1)/grain);
          }
          quad('basalt',p(x,start,low),p(x,end,low),p(x,end,.12),p(x,start,.12),.5,length/3,1.7);
          // The carved stripe runs vertically on the sheet. Lay it along
          // the sloping rail at the same scale as the rivets across it.
          const run=Math.hypot(length,b.z-a.z);
          // Fit whole or half repeats around the centre post so neither
          // the posts nor the ends cut through the painted studs.
          const repeats=Math.round(2*run/1.9)/2,strip=.19*repeats/run;
          for(const z of [.08,.87]){
            const u=x-sign*.078,v=x+sign*.1;
            for(const edge of [u,v]){
              quad('oak',p(edge,start,z),p(edge,end,z),p(edge,end,z+.19),p(edge,start,z+.19),
                lanternBridge?[.91,.83,.71]:.88,repeats,strip,1.5-repeats/2,.064-strip/2,0,true);
            }
            quad('iron',p(u,start,z+.19),p(v,start,z+.19),p(v,end,z+.19),p(u,end,z+.19),
              lanternBridge?[1.10,1.19,1.28]:1.16,.18,length/2.1);
            quad('oak',p(u,start,z),p(v,start,z),p(v,end,z),p(u,end,z),
              lanternBridge?[.59,.53,.45]:.58,.18,length/2);
          }
          for(let n=1;n<length/.57;n++){
            const k=start+n*.57,t=dir(x,k);
            const h=a.z+(b.z-a.z)*(k-start)/length;
            slab('iron',t.x,t.y,h+.19,.046,.046,.76,.97);
          }
        }else quad(rock,p(x,start,0),p(x,end,0),p(x,end,3.76),p(x,start,3.76),.84,length/3.2,1.24);
        for(const dz of (bridge?[3.47]:[.04,3.46])){
          const u=x*.985;
          quad('gold',p(u,start,dz),p(u,end,dz),p(u,end,dz+.15),p(u,start,dz+.15),.68,length/1.85,.24);
        }
        for(let j=0;j<3;j++){
          const k=start+length*(j+.5)/3;
          const y=a.z+(b.z-a.z)*(k-start)/length;
          const t=dir(x*.982,k);
          slab('oak',t.x,t.y,y-.1,.117,.117,4,.94);
          if(g.s.n===1&&a.ix===0&&d===0)postShoe(t,sign,y,(b.z-a.z)/length);
          if(j===1){
            // Set into the post, leaving clearance for the camera near plane.
            const q=dir(sign*(gap-.12),k);
            slab('iron',q.x,q.y,y+1.4,d%2 ? .14 : .055,d%2 ? .055 : .14,.26,1,true);
            const post=dir(sign*(gap-.19),k);
            if(bridge)post.wallTorch=true;
            fire(post,y+1.92,sign===1&&a.seed%2===0,.77);
          }
          if(sign===1)continue;
          const centre=dir(0,k);
          slab('oak',centre.x,centre.y,y+3.51,d%2 ? .14:gap,d%2?gap:.14,.35,.86);
        }
      }
      for(const side of [-1,1]){
        const u=.89*side;
        quad('iron',p(u-.036,start,.013),p(u+.036,start,.013),p(u+.036,end,.013),p(u-.036,end,.013),.7,.18,length);
      }
    }
    // Fitted kennels stay inside the wall plinth. Use the rim of the cast
    // iron tile for staves, leaving its central boss to the door hardware.
    function grille(pos,k,left,right,pen){
      const at=(u,h,depth)=>pos(u,k-depth*.72,h);
      const plate=(tex,x,y,b,t,depth,tone,du=1,dv=1)=>
        quad(tex,at(x,b,depth),at(y,b,depth),at(y,t,depth),at(x,t,depth),tone,du,dv);
      const width=right-left,n=Math.round(width/.34);
      plate('basalt',left,right,1.28,2.94,.03,.22);
      plate('oak',left,right,.32,1.32,.08,.66,width/1.8,.55);
      const iron=pen==='rust'?[2.5,1.02,.54]:[1.45,1.53,1.64];
      for(let i=0;i<=n;i++){
        const x=left+i*width/n;
        for(const side of [-1,1]){
          const a=x+.056*side;
          quad('iron',at(a,1.29,.05),at(x,1.29,.145),at(x,2.94,.145),at(a,2.94,.05),
            side===1?.59:iron,.08,.72,.12,.14);
        }
      }
      for(const h of [1.22,2.84])plate('iron',left-.08,right+.08,h,h+.17,.16,iron,width*.7,.17);
      const mid=(left+right)/2;
      if(pen==='cross'){
        for(const s of [-1,1]){
          const p=(u,h)=>at(mid+u*s,h,.19+s*.014),r=width*.47;
          quad('iron',p(-r-.09,1.29),p(-r+.09,1.29),p(r+.09,2.93),p(r-.09,2.93),1.83,.16,1.4);
        }
      }else if(pen==='claw'){
        for(const i of [-1,0,1]){
          const p=(u,h,d)=>at(mid+i*.18+u,h,d);
          const low=.44+.1*i*i,high=1.19-.05*i;
          quad('oak',p(-.37,low,.09),p(-.33,low,.09),p(.33,high,.09),p(.19,high-.04,.09),.14);
          quad('oak',p(-.37,low,.10),p(.19,high-.04,.10),p(.32,high,.10),p(.14,high-.07,.10),2.5);
        }
      }
    }
    // Recess the bed beneath the walking plane. A flush brass surround
    // marks the safe square without adding a lip to collision or navigation.
    function basin(a){
      const {x,y,half:r}=a.pool,z=a.z,k=a.size;
      const west=x-r,east=x+r,north=y-r,south=y+r;
      function paving(l,t,h,b){
        quad('flag',[l,b,z],[h,b,z],[h,t,z],[l,t,z],1,
          (h-l)*.32,(b-t)*.32,(l-a.x+k)*.32,(t-a.y+k)*.32);
      }
      paving(a.x-k,a.y-k,a.x+k,north);
      paving(a.x-k,south,a.x+k,a.y+k);
      paving(a.x-k,north,west,south);
      paving(east,north,a.x+k,south);
      quad('ashlar',[west,south,z-.19],[east,south,z-.19],[east,north,z-.19],[west,north,z-.19],
        [.08,.94,.91],1.14,1.14);
      for(let d=0;d<4;d++){
        const at=(u,v,h)=>point(offset(a.pool,d,u,v),z+h);
        quad('basalt',at(-r,r,-.2),at(r,r,-.2),at(r,r,0),at(-r,r,0),[.18,.85,.95],1.2,.21);
        for(const [inner,outer,key,h] of [[r,r+.041,'gold',.016],[r+.041,r+.161,'iron',.012],[r+.161,r+.193,'gold',.016]]){
          quad(key,at(-inner,inner,h),at(inner,inner,h),at(outer,outer,h),at(-outer,outer,h),1.42,1,.16);
        }
        for(const t of [-.86,0,.86]){
          quad('gold',at(t-.09,r+.1,.021),at(t,r+.018,.021),at(t+.09,r+.1,.021),at(t,r+.182,.021),1.42);
        }
      }
    }
    // Keep the hammer weave. The thread color follows the floor, the cut marks the room.
    const thread={
      2:[1.08,1.01,.54], // bronze
      3:[.95,1.19,1.58], // spider silk
      4:[1.14,.80,.46], // rust
      5:[1.03,.78,1.53], // violet
      6:[1.29,1,.39], // embers
      7:[.74,1.24,1.64], // cold stone
      8:[.78,1.31,.79], // the Eye
      9:[1.25,.61,.45], // dragon blood
      10:[1.22,1.32,1.01] // temple gold
    }[g.s.n];
    // Paired lift banners carry the floor's colors back to the arrival hall.
    // Rise at the outer edge, quarter and center, in half-widths.
    const liftHem={
      2:[0,.78,.24], // split bronze teeth
      3:[.8,.7,0], // silk taper
      4:[0,0,.9], // broad forks
      5:[.25,0,.85], // swept wings
      6:[.95,.12,.55], // tongues of flame
      7:[.8,0,0], // chamfered stone
      8:[0,.95,0], // twin notches
      9:[.42,.88,0], // fangs
      10:[1,.46,.26] // shield
    }[g.s.n];
    const pens={'moved-wargs-deep':'claw','moved-wargs-mid':'cross','moved-wargs-east':'rust'};
    for(const a of areas){
      ({quad,finish,model}=section());
      const {x,y,z,size:k,roof:H,scene,seed}=a;
      const pen=g.s.n===4&&pens[g.rooms[a.ix].id];
      const eyeHall=g.s.n===8&&scene==='palace'&&a.boss&&g.rooms[a.ix].id==='beholder-lair';
      const ground=(u,v,h=0)=>[x+u,y+v,z+h];
      const material=a.cave?'basalt':scene==='forge'||scene==='vault'?'iron':scene==='hold'?'oak':'ashlar';
      const wood=a.cave||scene==='mine'||scene==='hold';
      if(a.pool)basin(a);
      else quad('flag',ground(-k,k),ground(k,k),ground(k,-k),ground(-k,-k),1,k*.64,k*.64);
      quad(a.cave?'basalt':'ashlar',ground(-k,k,H),ground(k,k,H),ground(k,-k,H),ground(-k,-k,H),.48,k*.55,k*.55);
      if(a.hall){
        const r=a.pool?1.76:2.64,depth=a.pool?r:k*.5;
        quad('iron',ground(-r,0,.009),ground(0,depth,.009),ground(r,0,.009),ground(0,-depth,.009),.78);
        for(const s of [-1,1]){
          const dz=H-.48;
          slab(wood?'oak':'ashlar',x+(k-1.9)*s,y,z+dz,.44,k,.49,.65);
          slab(wood?'oak':'ashlar',x,y+(k-1.9)*s,z+dz,k,.44,.49,.65);
        }
      }
      // Faceted cave teeth and luminous seams share the same geometry but
      // taper in opposite directions. Keep the middle of each portal clear.
      function shard(x,y,z,h,r,gem,lean){
        const edge=(i,k,t)=>[x+Math.cos(i*Math.PI/3)*r*k+lean*t,y+Math.sin(i*Math.PI/3)*r*k,z+h*t];
        if(!gem){
          // Wrap one repeat around the six facets. Both courses sample
          // the same row at the shoulder, with a different start per tooth.
          const u=x*.37,v=y*.41,length=-h*.54;
          for(let i=0;i<6;i++){
            const left=u+i/6,light=.77+.26*Math.cos(i);
            quad('basalt',edge(i,1,0),edge(i+1,1,0),edge(i+1,.51,.7),edge(i,.51,.7),
              light*.88,1/6,length*.7,left,v+length*.3);
            quad('basalt',edge(i,.51,.7),edge(i+1,.51,.7),edge(i+1,.04,1),edge(i,.04,1),
              light*1.12,1/6,length*.3,left,v);
          }
          // Close the existing flat end without extending into the room.
          const tip=i=>edge(i,.04,1);
          quad('basalt',tip(0),tip(1),tip(2),tip(3),.87,.03,.015,u,v);
          quad('basalt',tip(3),tip(4),tip(5),tip(0),.87,.03,.015,u,v);
          return;
        }
        for(let i=0;i<6;i++){
          if(g.s.n===1&&(a.ix===0||a.ix===1)){
            // Mirror the lit faces across the hall. Keep the entrance cut,
            // but fold the grain back on alternate Cave-In facets so the
            // edges meet. Scale the strip to avoid the metal trim at its base.
            const caveIn=a.ix===1,reverse=caveIn&&i%2===1;
            const face=seamFaces[x<a.x?i:(8-i)%6];
            const tip=[face[0]*2.1,face[1]*1.26,face[2]*1.22];
            const u=reverse?.25:.19,width=reverse?-.06:.06;
            const length=caveIn?h*.074:.15,shoulder=.27+.3*length;
            quad('iron',edge(i,1,0),edge(i+1,1,0),edge(i+1,.51,.7),edge(i,.51,.7),face,width,.7*length,u,shoulder);
            quad('iron',edge(i,.51,.7),edge(i+1,.51,.7),edge(i+1,.04,1),edge(i,.04,1),tip,width,.3*length,u,.27);
            continue;
          }
          const b=.77+.26*Math.cos(i);
          const tint=scene==='forge'?[2.5*b,.73*b,.32]:scene==='palace'?[1.48*b,.59,2*b]:[.39,1.76*b,2.22*b];
          quad('iron',edge(i,1,0),edge(i+1,1,0),edge(i+1,.51,.7),edge(i,.51,.7),tint,.23,.71);
          quad('iron',edge(i,.51,.7),edge(i+1,.51,.7),edge(i+1,.04,1),edge(i,.04,1),tint,.23,.24);
        }
      }
      if(a.cave||scene==='mine'){
        for(let i=0;i<25;i++){
          const u=Math.sin(i*17+seed)*(k-.36),v=Math.cos(i*31+seed*3)*(k-.36);
          const r=.24+.5*((seed+7*i)%17)/16;
          shard(x+u,y+v,z+H,-1.98*r,r,false,.28*Math.sin(i));
        }
      }
      // Shards, light, camera clearance and the sounding prompt share an anchor.
      if(a.crystals){
        for(const {x:X,y:Y} of a.crystals){
          const s=X<x?-1:1;
          for(let i=0;i<7;i++)shard(X+.19*Math.sin(i*3),Y+.14*(i-3),z,
            .46+.26*((seed+3*i)%7),.16,true,-s*.14*(i%4));
          fire({x:X-s*.25,y:Y},z+1.04,scene!=='forge',.61);
        }
      }
      for(const item of a.props)if(item.brazier){
        const {x:X,y:Y,r}=item;
        slab('ashlar',X,Y,z,r,r,.32);
        slab('iron',X,Y,z+.32,.3,.3,.69,.72,true);
        // Flare the iron bowl into four raised points. A thin band of
        // hammered gold traces the lip above a recessed bed of coals.
        const ice=scene==='throne',coals=ice?[.24,.62,1.28]:[1.41,.44,.19];
        for(let d=0;d<4;d++){
          const at=(u,v,h)=>point(offset(item,d,u,v),z+h);
          const floor=at(0,.3,1.01),neck=at(0,.4,1.19),lip=at(0,.42,1.23);
          const coal=at(0,.29,1.18);
          quad('iron',at(0,0,1.18),at(-.29,0,1.18),at(-.29,.29,1.18),coal,coals);
          for(const sign of [-1,1]){
            const foot=at(sign*.3,.3,1.01),edge=at(sign*.48,.48,1.28);
            const tip=at(sign*.5,.5,1.32),inside=at(sign*.29,.29,1.18);
            quad('iron',floor,foot,edge,neck,sign===1?.43:.56);
            quad('gold',neck,edge,tip,lip,.59,.7,.14);
            quad('iron',lip,tip,inside,coal,.36);
          }
        }
        fire({...item,ix:a.ix},z+1.8,ice,1.34);
      }
      if(scene==='palace'||scene==='throne'||scene==='chapel'||a.boss){
        for(const s of [-1,1]){
          const at=(u,v)=>ground(a.pool?u*.71:u,v,.018);
          quad('cloth',at(-1.06,1.2*s),at(1.06,1.2*s),at(1.06,k*s),at(-1.06,k*s),
            eyeHall?[.62,1.12,.72]:scene==='palace'?[1.53,.51,1.28]:scene==='throne'&&a.boss?[.66,.86,1.19]:[1.28,.73,.53],1,1.55);
          for(const j of [-1,1]){
            const t1=j*1.06,t2=j*1.17;
            quad('gold',at(t1,1.2*s),at(t2,1.2*s),at(t2,k*s),at(t1,k*s),.95,.15,3);
          }
        }
      }
      if(a.landing){
        const {x,y,r,h}=a.landing;
        slab('ashlar',x,y,z,r-.2,r,h-.09,.94);
        slab('gold',x,y,z+h-.09,r-.18,r+.015,.09,.9,true);
        fire({x:x+.24,y},z+h+.86,true,.58);
      }
      for(const item of a.props){
        if(item.name)model(item.name==='Barrel'?'Barrel_open':item.name,item,z,item.h,item.angle);
        if(item.name==='Column_Broken')soundingFork(quad,item,z);
        // Walkable remains have no collision radius, but span two model heights.
        const span=item.name==='Bones'?item.h*2.6:item.r*4;
        shadows.push({...item,z:z+.024,w:span,h:span});
        if(item.name==='Candelabrum_tall')fire(item,z+item.h+.05,false,.36);
      }
      for(const p of a.posts)pier(p,z,p.r,H,material,a.hall);
      for(let d=0;d<4;d++){
        const buried=g.s.n===1&&a.ix===0&&d===2;
        const b=areas[a.exits[d]],hidden=a.secret?.d===d;
        const t=(u,v=k)=>offset(a,d,u,v), pos=(u,v,h)=>point(t(u,v),z+h);
        const span=(mat,u,v,y0,y1,del=0,tone=1,tiled=false)=>{
          panel(mat,t(u,k-del),t(v,k-del),z+y0,z+y1,tone,tiled?(v-u)/3.2:1,tiled?(y1-y0)/3.1:1);
        };
        const box=(tex,u,v,w,th,h,ht,tone=1,fitted=false)=>{
          const p=t(u,v);slab(tex,p.x,p.y,z+h,d%2?th:w,d%2?w:th,ht,tone,fitted);
        };
        // Cut masonry only on a real map edge or the working vault seal.
        const w=b?gap:hidden?1.19:0,th=b?3.76:hidden?3.04:0;
        if(buried){
          span(material,-k,-1.37,0,H,0,.84,true);
          span(material,1.37,k,0,H,0,.84,true);
          span(material,-1.37,1.37,3.76,H,0,.84,true);
          caveIn(a);
        }else if(!w){
          span(material,-k,k,0,H,0,.84,true);
        }else{
          // Bridge shafts have a closed end behind each jamb. Bring the
          // finished wall forward so it never shares the cap's depth.
          const face=b&&(scene==='bridge'||b.scene==='bridge') ? .016 : 0;
          span(material,-k,-w,0,H,face,.87,true);span(material,w,k,0,H,face,.87,true);
          span(material,-w,w,th,H,0,.8,true);
        }
        if(b&&d<2){
          const part={quad,finish,model};
          ({quad,finish,model}=section());
          corridor(a,d,b);
          geometry.push({ix:a.ix,other:b.ix,finish});
          ({quad,finish,model}=part);
        }
        if(hidden){
          const j=7.52,h=3.06;
          quad('flag',pos(-w,k,0),pos(w,k,0),pos(w,j,0),pos(-w,j,0),.8);
          quad('basalt',pos(-w,k,h),pos(w,k,h),pos(w,j,h),pos(-w,j,h),.65);
          for(const s of [-1,1])panel('ashlar',t(s*w,k),t(s*w,j),z,z+h,.62);
          panel('iron',t(-w,j),t(w,j),z,z+h,.74);
          fire(t(.79,j-.18),z+2.14,true,.65);
        }
        if(!w&&!buried){
          if(a.cave){
            // Fit one continuous sheet from ceiling to floor. Keep the
            // texture border out of the wall and use the same scale across it.
            const scale=.98/H,tile=2*k*scale/7;
            for(let i=0;i<7;i++){
              const u=(2*i/7-1)*k,v=(2*(i+1)/7-1)*k;
              const edge=(side,h)=>pos(side,k-.072-.057*Math.sin(side*5+seed+h),h);
              for(const [bottom,top,c] of [[0,1.9,.84],[1.9,H,.72]]){
                quad('basalt',edge(u,bottom),edge(v,bottom),edge(v,top),edge(u,top),c,
                  tile,(top-bottom)*scale,i*tile,.01+(H-top)*scale);
              }
            }
          }else{
            // Offset the crest above eye level. The full-height glowing
            // king relief is reserved for vaults that can actually open.
            box('basalt',0,k-.04,k,.13,0,.42,.83);
            // Set the cornice behind the hanging cloth (.098 m off the wall).
            box(wood?'oak':'basalt',0,k-.025,k,.04,3.03,.45,.84);
            span('gold',-k,k,3.18,3.32,.08,.85,true);
            if(a.hall||scene==='chapel'){
              const center=3.25,r=1.06;
              quad('iron',pos(-r,k-.22,center-r),pos(r,k-.22,center-r),
                pos(r,k-.22,center+r),pos(-r,k-.22,center+r),1.06);
            }
          }
        }else if(w){
          // Stepped lintels with corbels and a keystone over every aperture.
          const h=th;
          box(wood?'oak':'ashlar',0,k-.10,w+.67,.28,h-.17,.54,1.02);
          box('gold',0,k-.21,w+.69,.24,h+.32,.17,1.14,true);
          for(const sign of [-1,1]){
            const u=sign*(w+.24);
            box(wood?'oak':'ashlar',u,k-.09,.24,.32,0,h,.92);
            if(b&&g.s.n===2&&g.rooms[a.ix].id==='king-hall'&&g.rooms[b.ix].id==='hourglass-vault'){
              hourglasses.push(hourglass(quad,pos,u,k));
            }
            for(const height of [0,.46,h-.74])box('iron',u,k-.095,.249,.35,height,.39,.94,true);
            for(let i=0;i<3;i++){
              const r=.25+.09*i;
              box('ashlar',sign*(w-r+.19),k-.13,r,.31,h-.70+.205*i,.22,.88);
            }
          }
          if(b){
            const r=Math.min(.84,(H-h)*.45);
            box('iron',0,k-.43,r,.16,h-.4,r*1.84,1,true);
            span('lion',-r*.95,r*.95,h-.34,h-.42+r*1.84,.6,1.18);
          }
        }
        for(const s of [-1,1]){
          const lo=w+.45,hi=k-.23;
          if(lo>=hi)continue;
          const mid=(hi+lo)/2,u=mid*s;
          box('basalt',u,k-.11,(hi-lo)/2,.16,0,.32,.66);
          if(pen){
            const r=(hi-lo)/2-.16;
            grille(pos,k,u-r,u+r,pen);
          }else if(a.hall||!a.cave){
            const banner=Math.min((hi-lo)*.29,.86);
            const id=g.rooms[a.ix].id;
            if(a.ix===0&&liftHem){
              const top=H-.89,rows=Math.ceil((top-1.49)/.86);
              const hem=i=>pos(u+(i-2)*banner/2,k-.098,1.49+banner*liftHem[2-Math.abs(i-2)]);
              // A bright woven selvedge follows the cut without adding an overlapping surface.
              const trim=i=>{const p=hem(i);p[2]+=.085;return p;};
              const head=i=>pos(u+(i-2)*banner/2,k-.098,top);
              for(let i=0;i<4;i++){
                quad('cloth',hem(i),hem(i+1),trim(i+1),trim(i),[3.4,2.5,1.5],.25,.025,i/4,.975,1);
                quad('cloth',trim(i),trim(i+1),head(i+1),head(i),thread,.25,.975,i/4,0,rows);
              }
            }else if(thread&&(id==='forge'||id==='chest')){
              const hem=1.49,cut=banner*.54;
              const edge=id==='forge'?hem+cut:hem,center=id==='forge'?hem:hem+cut;
              const at=(x,height)=>pos(x,k-.098,height);
              const left=u-banner,right=u+banner,top=H-.89;
              // Each half is at most .86 m wide. Match rows along the shared seam.
              const rows=Math.ceil((top-hem)/.86);
              quad('cloth',at(left,edge),at(u,center),at(u,top),at(left,top),thread,.5,1,0,0,rows);
              quad('cloth',at(u,center),at(right,edge),at(right,top),at(u,top),thread,.5,1,.5,0,rows);
            }else span('cloth',u-banner,u+banner,1.49,H-.89,.098,eyeHall?[.69,1.16,.76]:scene==='palace'?[1.45,.47,1.3]:scene==='throne'?(a.boss?[.72,.87,1.06]:[1.55,.4,.48]):scene==='crystal'&&g.s.n===7?[.65,.82,.97]:.87);
            box('gold',u,k-.14,banner+.15,.12,H-.88,.15,1,true);
          }
          // Keep the mining face clear of the torch bracket and loose stones.
          const seam=a.anchor.d===2&&((d===2&&s<0)||(d===1&&s>0));
          if(!seam&&(a.hall||d%2===(s>0?1:0))){
            // The nearest saved eye is .28 m off the wall. Keep the lip
            // within .18 m, clear of the .09 m software near plane, and
            // seat the bracket beside the jamb instead of through it.
            const at=s*(w?w+.75:1.6);
            box('iron',at,k-.073,.19,.083,1.17,.55,1,true);
            box('gold',at,k-.089,.22,.089,1.65,.14,1.16,true);
            fire({...t(at,k-.19),wallTorch:true},z+2.17,hidden||scene==='crystal'||scene==='palace'||scene==='web',.96);
          }
          if(b&&a.hall){
            const spanW=Math.min(.79,(hi-lo)*.32);
            span('gold',u-spanW*.82,u+spanW*.82,.63,1.38,.175,.77);
          }
          if(w&&!seam){
            for(let i=1;i<5;i++){
              const side=w+.65+(k-w-.79)*((seed*i+19*d+7*i*i)%37)/37;
              const r=.078+((i+seed+d)%4)*.045;
              model(i%2?'Rock1':'Rock4',t(side*s,k-.41-.14*(i%3)),z-.017,r,i*seed);
            }
          }
        }
      }
      geometry.push({ix:a.ix,finish});
      // Keep lids and seals separate from the room's immutable mesh. Searching
      // removes both batches without rebuilding or uploading the masonry.
      if(a.tools)dressing.push({...a.tools,z,h:1,art:'rubble'});
      const casks=a.props.filter(item=>item.name==='Barrel');
      if(casks.length){
        const seals=section(false);
        for(const cask of casks){
          supplySeal(seals.quad,cask,z);
          seals.model('Barrel_lid',cask,z,cask.h,cask.angle);
        }
        geometry.push({ix:a.ix,seal:true,finish:seals.finish});
      }
    }
    // The last room's drawing functions also close over its recorded commands.
    quad=finish=model=null;
    // Bake a local diffuse field once per room. Every surface samples the same
    // flame positions, including lamps outside the eight live specular slots.
    const zones=new Map(),firstFloor=g.s.n===1;
    function bake(batch){
      const a=areas[batch.ix],b=areas[batch.other];
      const key=b?a.ix+'-'+b.ix:a.ix;
      if(!zones.has(key)){
        const x=b?(a.x+b.x)/2:a.x,y=b?(a.y+b.y)/2:a.y;
        zones.set(key,lights.filter(l=>(l.x-x)**2+(l.y-y)**2<(b?7:10)**2));
      }
      const local=zones.get(key),v=batch.data;
      const entrance=firstFloor&&a.ix===0&&!b;
      const firstRamp=firstFloor&&a.ix===0&&b&&b.ix===a.exits[0]&&batch.key==='flag';
      const crystals=entrance&&batch.key==='flag'&&a.crystals;
      const landing=firstFloor&&a.ix===areas[0].exits[0]&&!b;
      for(let i=0;i<v.length;i+=8){
        const x=v[i],y=v[i+1],z=v[i+2],h=z-a.z;
        let amber=0,frost=0;
        for(const l of local){
          const d=(x-l.x)**2+(y-l.y)**2+(z-l.z)**2;
          if(d>=22)continue;
          const k=l.h*(1-d/22)/(1+.79*d);
          if(l.ice)frost+=k;else amber+=k;
        }
        // The gate torches rake across the slide. Let the cold light from
        // the centre stone catch the broken edges above the floor.
        if(entrance&&h<.72){
          const u=Math.abs(x-a.x),north=a.y-y;
          const falloff=Math.min(1,(.72-h)*4);
          const spill=Math.max(0,1-((u-2.47)**2*.36+(north-3.25)**2*.13));
          amber+=.32*spill*spill*falloff;
          const seam=Math.max(0,1-(u*u*.15+(north-.45)**2*.5));
          frost+=.20*seam*seam*falloff;
          if(batch.key==='basalt'){
            const facet=Math.min(1,Math.max(0,h*4))*falloff;
            const lift=Math.max(0,1-Math.abs(north-1.1)*.66)*facet*Math.max(0,Math.min(1,4-u));
            amber+=.38*lift;
            frost+=.09*lift;
          }
        }
        // The low shards throw a wider pool across the entrance flags
        // than the point light above them. Keep the spill off the ramp.
        if(crystals&&Math.abs(h)<1e-5){
          for(const crystal of crystals){
            const dx=x-crystal.x,dy=y-crystal.y;
            const pool=Math.max(0,1-dx*dx*.12-dy*dy*.32);
            frost+=.42*pool*pool;
          }
        }
        // Recesses at the foot and crown of a wall, cool overhead fill and
        // a warmer indirect bounce on the stone around each torch bracket.
        const edge=Math.max(Math.abs(x-a.x),Math.abs(y-a.y));
        const corner=b?0:Math.max(0,1-Math.abs(edge-a.size)*.71);
        let occlusion=1-corner*(.19+.41*Math.max(0,1-h*1.1))-.18*Math.max(0,Math.min(1,(h-3)*.24));
        let sky=b?passageSky:Math.max(0,1-edge/a.size)*.42;
        // Cool reflected light down the centre of the first ramp. Fade
        // to the existing sill values at both ends and keep the torch edges warm.
        if(firstRamp){
          const t=(a.y-y-a.size)/(stride-a.size-b.size);
          const centre=Math.max(0,1-((x-a.x)/gap)**2);
          // Float32 mesh coordinates can round just beyond the end tiles.
          if(t>1e-5&&t<1-1e-5&&centre>1e-5)sky+=.34*4*t*(1-t)*centre;
        }
        // Continue the passage light through the first ramp and both
        // side doors of the Cave-In. Keep the northern oak bridge shaded.
        if((entrance||landing)&&batch.key==='flag'&&Math.abs(h)<1e-5&&corner){
          const dx=Math.abs(x-a.x),dy=y-a.y;
          const side=dx>Math.abs(dy);
          const open=side?landing:(entrance?dy<0:dy>0);
          const across=side?Math.abs(dy):dx;
          const opening=open?corner*Math.min(1,Math.max(0,(gap-across)/.5)):0;
          occlusion+=(passageFloor-occlusion)*opening;
          sky+=(passageSky-sky)*opening;
        }
        v[i+5]*=(.52+sky*.52+amber*2.82+frost*.07)*occlusion;
        v[i+6]*=(.70+sky*.87+amber*1.27+frost*1.37)*occlusion;
        v[i+7]*=(.99+sky+amber*.30+frost*2.23)*occlusion;
      }
    }
    function visible(seen){
      const result=[];
      for(const part of geometry){
        // A corridor is visible from either end, even if its owner is hidden.
        if(seen&&!seen.has(part.ix)&&!seen.has(part.other))continue;
        if(!part.ready){
          const {finish,...location}=part;
          const ready=finish();
          for(const batch of ready){
            Object.assign(batch,location);
            bake(batch);
          }
          part.ready=ready;
          part.finish=null; // Discard recorded commands. Keep stable GPU cache keys.
        }
        result.push(...part.ready);
      }
      return result;
    }
    const scene={lights,dressing,shadows,hourglasses};
    return defer?{...scene,visible}:{...scene,batches:visible()};
  }
  root.MacarStone={batches,build,point};
})(globalThis);
