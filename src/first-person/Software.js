/* Low-resolution path for browsers without WebGL. Uses the same triangles,
 * near-plane clipping, perspective-correct UVs and a reciprocal-depth buffer. */
(function(root){
  'use strict';
  root.MacarSoftware=(canvas,texture)=>{
    const ctx=canvas.getContext('2d',{alpha:false}),buffers=new Map();
    let frame,depth,backdrop,width,height,rgba,cam;
    function texels(key){
      if(buffers.has(key))return buffers.get(key);
      const {c,kind,tile}=texture(key);
      const info={w:c.width,h:c.height,kind,tile,data:c.getContext('2d').getImageData(0,0,c.width,c.height).data};
      buffers.set(key,info);return info;
    }
    function drawTriangle(a,b,c,tex){
      const x0=a[0],x1=b[0],x2=c[0],y0=a[1],y1=b[1],y2=c[1];
      const left=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),right=Math.min(width-1,Math.floor(Math.max(x0,x1,x2)));
      const top=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),bottom=Math.min(height-1,Math.floor(Math.max(y0,y1,y2)));
      if(right<left||bottom<top)return;
      const det=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0);
      if(!det)return;
      const bx=(y2-y0)/det,by=(x0-x2)/det,cx=(y0-y1)/det,cy=(x1-x0)/det;
      const {w,h,kind,tile,data}=tex,fog=cam.mist;
      const A=1/a[2],B=1/b[2],C=1/c[2];
      for(let y=top;y<=bottom;y++){
        let v=(left-x0)*bx+(y-y0)*by,u=(left-x0)*cx+(y-y0)*cy;
        for(let x=left;x<=right;x++,v+=bx,u+=cx){
          const l=1-v-u;
          if(v<-.00001||u<-.00001||l<-.00001)continue;
          const i=y*width+x,aa=l*A,bb=v*B,cc=u*C,iz=aa+bb+cc;
          if(iz<depth[i])continue;
          const z=1/iz;
          let tx=(a[3]*aa+b[3]*bb+c[3]*cc)*z,ty=(a[4]*aa+b[4]*bb+c[4]*cc)*z;
          tx=tile?tx-Math.floor(tx):Math.min(.99999,Math.max(0,tx));
          ty=tile?ty-Math.floor(ty):Math.min(.99999,Math.max(0,ty));
          const id=4*((ty*h|0)*w+(tx*w|0)),p=i*4;
          if(data[id+3]<(kind===2||kind===5?84:6))continue;
          const fade=Math.min(1,z*z*.00145);
          if(kind===5){
            const l=(.28*data[id]*a[5]+.60*data[id+1]*a[6]+.12*data[id+2]*a[7]);
            rgba[p]=.29*backdrop[p]+.71*(6+.69*l+.00086*l*l);
            rgba[p+1]=.29*backdrop[p+1]+.71*(46+1.16*l+.0011*l*l);
            rgba[p+2]=.29*backdrop[p+2]+.71*(61+1.32*l+.00086*l*l);
            depth[i]=iz;
          }else if(kind>2){
            const f=data[id+3]*(1-fade)/255;
            for(let k=0;k<3;k++)rgba[p+k]=rgba[p+k]*(kind===4?1:1-f)+data[id+k]*f*a[k+5];
          }else{
            depth[i]=iz;
            const lamp=(kind===2?1.04:.5+.87/(1+.18*z*z));
            for(let k=0;k<3;k++)rgba[p+k]=data[id+k]*a[5+k]*lamp*(1-fade)+fog[k]*255*fade;
          }
          rgba[p+3]=255;
        }
      }
    }
    const near=.09,vertices=[[],[],[]],scratch=[[],[],[],[]];
    function batch({key,data}){
      const tex=texels(key),eye=cam.eye,r=cam.right,u=cam.up,f=cam.forward;
      const X=width*.5,Y=height*.5,sx=X*cam.scale[0],sy=Y*cam.scale[1];
      for(let n=0;n<data.length;n+=24){
        let front=0;
        for(let i=0;i<3;i++){
          const v=vertices[i],idx=n+8*i;
          const x=data[idx]-eye[0],y=data[idx+1]-eye[1],z=data[idx+2]-eye[2];
          v[0]=(x*r[0]+y*r[1])*sx;v[1]=-(x*u[0]+y*u[1]+z*u[2])*sy;
          v[2]=x*f[0]+y*f[1]+z*f[2];
          if(v[2]>=near)front++;
          for(let k=3;k<8;k++)v[k]=data[idx+k];
        }
        if(!front)continue;
        if(vertices.every(v=>v[2]>28)||vertices.every(v=>Math.abs(v[0])>X*v[2])&&
          (vertices.every(v=>v[0]>0)||vertices.every(v=>v[0]<0)))continue;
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
        drawTriangle(scratch[0],scratch[1],scratch[2],tex);
        if(count>3)drawTriangle(scratch[0],scratch[2],scratch[3],tex);
      }
    }
    return {soft:true,reset(){},draw(c,scene,animated){
      cam=c;
      if(width!==canvas.width||height!==canvas.height){
        width=canvas.width;height=canvas.height;frame=ctx.createImageData(width,height);rgba=frame.data;depth=new Float32Array(width*height);backdrop=null;
      }
      depth.fill(0);rgba.fill(0);
      for(const group of scene)batch(group);
      for(const group of animated)if(texels(group.key).kind<3)batch(group);
      let first=true;
      for(const group of animated)if(texels(group.key).kind===5){
        if(first){backdrop??=new Uint8ClampedArray(rgba.length);backdrop.set(rgba);first=false;}
        batch(group);
      }
      for(const group of animated){
        const kind=texels(group.key).kind;
        if(kind===3||kind===4)batch(group);
      }
      ctx.putImageData(frame,0,0);
    }};
  };
})(globalThis);
