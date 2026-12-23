/* Low-resolution path for browsers without WebGL. Uses the same triangles,
 * near-plane clipping, perspective-correct UVs and a reciprocal-depth buffer. */
(function(root){
  'use strict';
  // Approximate the WebGL spirit rim once per visible triangle, before clipping.
  function spiritRim(data,n,eye){
    const x=data[n],y=data[n+1],z=data[n+2];
    const ax=data[n+8]-x,ay=data[n+9]-y,az=data[n+10]-z;
    const bx=data[n+16]-x,by=data[n+17]-y,bz=data[n+18]-z;
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
    const dx=x+(ax+bx)/3-eye[0],dy=y+(ay+by)/3-eye[1],dz=z+(az+bz)/3-eye[2];
    const len=Math.sqrt((nx*nx+ny*ny+nz*nz)*(dx*dx+dy*dy+dz*dz));
    if(!len)return 0;
    const edge=1-Math.min(1,Math.abs(nx*dx+ny*dy+nz*dz)/len);
    return edge*edge;
  }
  root.MacarSoftware=(canvas,texture)=>{
    const ctx=canvas.getContext('2d',{alpha:false}),buffers=new Map();
    let frame,depth,backdrop,width,height,rgba,cam,packed;
    function texels(key){
      if(buffers.has(key))return buffers.get(key);
      const {c,kind,tile}=texture(key);
      const info={w:c.width,h:c.height,kind,tile,data:c.getContext('2d').getImageData(0,0,c.width,c.height).data};
      if(tile){
        let level=info;
        // Pre-filter world surfaces just once. Nearest sampling of a full
        // atlas in the distance otherwise turns the mortar into moving noise.
        for(let size=info.w/2;size>=32;size/=2){
          const data=new Uint8ClampedArray(size*size*4),src=level.data,row=level.w*4;
          for(let y=0;y<size;y++)for(let x=0;x<size;x++){
            const i=2*(y*row+4*x),j=(y*size+x)*4;
            for(let c=0;c<4;c++)data[j+c]=(src[i+c]+src[i+c+4]+src[i+c+row]+src[i+c+row+4])>>2;
          }
          level=level.next={w:size,h:size,kind,tile,data};
        }
      }
      buffers.set(key,info);return info;
    }
    function loadAttributes(data,n){
      for(let i=0;i<3;i++){
        const v=vertices[i],idx=n+8*i;
        v[3]=data[idx+3];v[4]=data[idx+4];
        v[5]=data[idx+5];v[6]=data[idx+6];v[7]=data[idx+7];
      }
    }
    function drawTriangle(a,b,c,tex,baked,opacity,rim,source,offset){
      const x0=a[0],x1=b[0],x2=c[0],y0=a[1],y1=b[1],y2=c[1];
      const left=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),right=Math.min(width-1,Math.floor(Math.max(x0,x1,x2)));
      const top=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),bottom=Math.min(height-1,Math.floor(Math.max(y0,y1,y2)));
      if(right<left||bottom<top)return;
      const det=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0);
      if(!det)return;
      // Fully projected facets may span no pixel centres. Only fetch their
      // material after rejection. Clipped vertices already carry interpolants.
      if(source){
        loadAttributes(source,offset);
        if(tex.kind===5)rim=spiritRim(source,offset,cam.eye);
      }
      const bx=(y2-y0)/det,by=(x0-x2)/det,cx=(y0-y1)/det,cy=(x1-x0)/det;
      if(tex.next){
        const uv=(b[3]-a[3])*(c[4]-a[4])-(b[4]-a[4])*(c[3]-a[3]);
        let footprint=Math.abs(uv/det)*tex.w*tex.h;
        while(footprint>4&&tex.next){tex=tex.next;footprint*=.25;}
      }
      const {w,h,kind,tile,data}=tex,fog=cam.mist;
      const A=1/a[2],B=1/b[2],C=1/c[2];
      // Keep UVs, tint and fog in locals throughout the pixel loop.
      const aU=a[3],aV=a[4],aR=a[5],aG=a[6],aB=a[7];
      const bU=b[3],bV=b[4],bR=b[5],bG=b[6],bB=b[7];
      const cU=c[3],cV=c[4],cR=c[5],cG=c[6],cB=c[7];
      const fogR=fog[0],fogG=fog[1],fogB=fog[2],cutoff=kind===2||kind===5?84:6;
      for(let y=top;y<=bottom;y++){
        let v=(left-x0)*bx+(y-y0)*by,u=(left-x0)*cx+(y-y0)*cy;
        let x=left;
        if(right-left>16){
          // Advance only while a single edge excludes the pixel. Preserve
          // each addition so UV and depth rounding match the full scan.
          if(bx>0)while(v<-.00001&&x<=right){v+=bx;u+=cx;x++;}
          if(cx>0)while(u<-.00001&&x<=right){v+=bx;u+=cx;x++;}
          if(bx+cx<0)while(1-v-u<-.00001&&x<=right){v+=bx;u+=cx;x++;}
        }
        for(;x<=right;x++,v+=bx,u+=cx){
          const l=1-v-u;
          if(v<-.00001||u<-.00001||l<-.00001){
            // Stop when an outside edge weight can only decrease to the right.
            // Leave a rounding margin for l, derived from two running sums.
            if((v<-.00001&&bx<=0)||(u<-.00001&&cx<=0)||(l<-.000011&&bx+cx>=0))break;
            continue;
          }
          const i=y*width+x,aa=l*A,bb=v*B,cc=u*C,iz=aa+bb+cc;
          if(iz<depth[i])continue;
          const z=1/iz;
          let tx=(aU*aa+bU*bb+cU*cc)*z,ty=(aV*aa+bV*bb+cV*cc)*z;
          tx=tile?tx-Math.floor(tx):Math.min(.99999,Math.max(0,tx));
          ty=tile?ty-Math.floor(ty):Math.min(.99999,Math.max(0,ty));
          const id=4*((ty*h|0)*w+(tx*w|0)),p=i*4;
          if(data[id+3]<cutoff)continue;
          const fade=Math.min(1,z*z*.0021);
          if(kind===5){
            const l=(.28*data[id]*aR+.60*data[id+1]*aG+.12*data[id+2]*aB);
            const alpha=(.71+.16*rim)*opacity;
            rgba[p]=(1-alpha)*backdrop[p]+alpha*(6+41*rim+.69*l+.00086*l*l);
            rgba[p+1]=(1-alpha)*backdrop[p+1]+alpha*(46+128*rim+1.16*l+.0011*l*l);
            rgba[p+2]=(1-alpha)*backdrop[p+2]+alpha*(61+140*rim+1.32*l+.00086*l*l);
            depth[i]=iz;
          }else if(kind>2){
            const f=data[id+3]*(1-fade)*opacity/255;
            // Light adds to the backdrop. Shadows attenuate it once per pixel.
            const prior=kind===4?1:1-f;
            rgba[p]=rgba[p]*prior+data[id]*f*aR;
            rgba[p+1]=rgba[p+1]*prior+data[id+1]*f*aG;
            rgba[p+2]=rgba[p+2]*prior+data[id+2]*f*aB;
          }else{
            depth[i]=iz;
            const lamp=kind===2?1.04:baked?.54+.62/(1+.23*z*z):.52+.89/(1+.18*z*z);
            const gain=z*lamp*(1-fade),veil=255*fade;
            rgba[p]=data[id]*(aR*aa+bR*bb+cR*cc)*gain+fogR*veil;
            rgba[p+1]=data[id+1]*(aG*aa+bG*bb+cG*cc)*gain+fogG*veil;
            rgba[p+2]=data[id+2]*(aB*aa+bB*bb+cB*cc)*gain+fogB*veil;
          }
        }
      }
    }
    const near=.09,vertices=[[],[],[]],scratch=[[],[],[],[]];
    function batch({key,data,opacity=1},baked=false){
      // Empty batches have no pixels; avoid lazy texture readback and mip construction.
      if(!data.length)return;
      let tex;
      const eye=cam.eye,r=cam.right,u=cam.up,f=cam.forward;
      const X=width*.5,Y=height*.5,sx=X*cam.scale[0],sy=Y*cam.scale[1];
      const ex=eye[0],ey=eye[1],ez=eye[2],rx=r[0],ry=r[1];
      const ux=u[0],uy=u[1],uz=u[2],fx=f[0],fy=f[1],fz=f[2];
      for(let n=0;n<data.length;n+=24){
        let front=0,outside=31;
        for(let i=0;i<3;i++){
          const v=vertices[i],idx=n+8*i;
          const x=data[idx]-ex,y=data[idx+1]-ey,z=data[idx+2]-ez;
          v[0]=(x*rx+y*ry)*sx;v[1]=-(x*ux+y*uy+z*uz)*sy;
          v[2]=x*fx+y*fy+z*fz;
          if(v[2]>=near)front++;
          const side=X*v[2],top=Y*v[2];
          outside&=(v[0]<-side?1:0)|(v[0]>side?2:0)|(v[1]<-top?4:0)|(v[1]>top?8:0)|(v[2]>28?16:0);
        }
        if(!front||outside)continue;
        // Static masonry can be completely outside the camera. Defer texture
        // readback and mip construction until a facet survives coarse culling.
        tex??=texels(key);
        // Most triangles are entirely in front. Project those directly
        // instead of copying all eight attributes through the clip buffer.
        if(front===3){
          for(let i=0;i<3;i++){
            const v=vertices[i];v[0]=X+v[0]/v[2];v[1]=Y+v[1]/v[2];
          }
          drawTriangle(vertices[0],vertices[1],vertices[2],tex,baked,opacity,0,data,n);
          continue;
        }
        // A near-plane cut needs all three original UVs and tints.
        loadAttributes(data,n);
        const rim=tex.kind===5?spiritRim(data,n,eye):0;
        let count=0;
        for(let i=0;i<3;i++){
          const a=vertices[i],b=vertices[(i+1)%3];
          if(a[2]>=near){
            const s=scratch[count++];
            for(let j=0;j<8;j++)s[j]=a[j];
          }
          if((a[2]>=near)!==(b[2]>=near)){
            const s=scratch[count++],t=(near-a[2])/(b[2]-a[2]);
            for(let j=0;j<8;j++)s[j]=a[j]+t*(b[j]-a[j]);
          }
        }
        for(let i=0;i<count;i++){
          const v=scratch[i];v[0]=X+v[0]/v[2];v[1]=Y+v[1]/v[2];
        }
        drawTriangle(scratch[0],scratch[1],scratch[2],tex,baked,opacity,rim);
        if(count>3)drawTriangle(scratch[0],scratch[2],scratch[3],tex,baked,opacity,rim);
      }
    }
    // Stonework batches are immutable until reset. Their vertex tints bake
    // the room lighting. Only projection and fog affect the software pass.
    const previous=[],projection=['eye','right','up','forward','scale','mist'];
    let groups=null,wallColor,wallDepth,ready=false;
    function stationary(scene){
      let same=groups!==null,index=0;
      for(const key of projection)for(const value of cam[key]){
        if(previous[index]!==value)same=false;
        previous[index++]=value;
      }
      if(!groups||groups.length!==scene.length||scene.some((group,i)=>group!==groups[i])){
        groups=scene.slice();
        return false;
      }
      return same&&scene.length>0;
    }
    function masonry(scene){
      const still=stationary(scene);
      if(still&&ready){
        packed.set(wallColor);depth.set(wallDepth);
        return;
      }
      depth.fill(0);
      rgba[0]=cam.mist[0]*255;rgba[1]=cam.mist[1]*255;rgba[2]=cam.mist[2]*255;rgba[3]=255;
      packed.fill(packed[0]);
      for(const group of scene)batch(group,true);
      // Only pay for a snapshot after a repeated view. Keep all moving
      // actors and effects outside it, including the spirit backdrop.
      ready=still;
      if(still){
        wallColor??=new Uint32Array(packed.length);
        wallDepth??=new Float32Array(depth.length);
        wallColor.set(packed);wallDepth.set(depth);
      }
    }
    return {soft:true,reset(){groups=null;},draw(c,scene,animated){
      cam=c;
      if(width!==canvas.width||height!==canvas.height){
        width=canvas.width;height=canvas.height;frame=ctx.createImageData(width,height);rgba=frame.data;depth=new Float32Array(width*height);packed=new Uint32Array(rgba.buffer);backdrop=null;
        groups=wallColor=wallDepth=null;
      }
      masonry(scene);
      for(const group of animated)if(group.data.length&&texels(group.key).kind<3)batch(group);
      let first=true;
      // Fully faded spirits must not overwrite visible color or depth.
      for(const group of animated)if(group.data.length&&group.opacity!==0&&texels(group.key).kind===5){
        if(first){backdrop??=new Uint8ClampedArray(rgba.length);backdrop.set(rgba);first=false;}
        batch(group);
      }
      for(const group of animated){
        if(!group.data.length)continue;
        const kind=texels(group.key).kind;
        if(kind===3||kind===4)batch(group);
      }
      ctx.putImageData(frame,0,0);
    }};
  };
})(globalThis);
