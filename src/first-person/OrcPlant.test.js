'use strict';
const assert=require('node:assert/strict');
require('./Figures');
const {sculpt,draw,contact}=globalThis.MacarFigures;

for(const low of [false,true]){
  const {indices,vertices,bones}=sculpt('orc',low);
  // Match the bottoms of the actual boot meshes in the streamed triangles.
  const soles=[9,10].map(bone=>{
    const ids=[];
    indices.forEach((j,i)=>{
      if(bones[j]===bone&&vertices[6*j+2]===0)ids.push(i);
    });
    assert(ids.length);
    return ids;
  });
  for(const yaw of [0,.83,Math.PI]){
    const m={art:'orc',x:0,y:0,size:1.95,attack:'Slam',duration:.91,phase:0};
    const frame=(wind,recovery,quiet=false)=>{
      Object.assign(m,{wind,recovery});
      const [front,rear]=draw(m,0,.91,quiet,yaw,low);
      return soles.map(ids=>ids.map(i=>{
        const k=i*8-front.data.length;
        return k<0?front.data.slice(i*8,i*8+3):rear.data.slice(k,k+3);
      }));
    };
    const idle=frame(0,0);
    for(const [wind,recovery] of [[.37,0],[.24,0],[.04,0],[0,.46],[0,.41],[0,.21],[0,0]]){
      const [lead,back]=frame(wind,recovery);
      assert.deepEqual(back,idle[1],'Rear boot stays planted through the whole slam');
      if(wind===.24)assert(lead.every(v=>v[2]>.08),'Lead boot clears the floor during the step');
      if(wind===.04||recovery>=.41){
        assert(lead.every(v=>Math.abs(v[2])<1e-6),'Lead sole lands flat before impact');
        const advance=(lead[0][0]-idle[0][0][0])*Math.sin(yaw)-(lead[0][1]-idle[0][0][1])*Math.cos(yaw);
        assert(advance>.18&&advance<.32,'Lead foot steps toward the target');
      }
      if(recovery===.46){
        // Standing camera, 16:9, 1.95 m duel. Include the upward hurt kick.
        const {x,y,z}=contact(m);
        const lateral=x*Math.cos(yaw)+y*Math.sin(yaw);
        assert(Math.abs(lateral)<.08&&z<1.12,'Cleaver contact stays centred below the face');
        const pitch=.062,depth=1.95-x*Math.sin(yaw)+y*Math.cos(yaw),height=z-1.46;
        const up=height*Math.cos(pitch)-depth*Math.sin(pitch);
        const forward=depth*Math.cos(pitch)+height*Math.sin(pitch);
        assert(forward>.5&&Math.abs(up/forward)*.93*16/9<.88,'Contact stays in the combat view');
      }
    }
    assert.deepEqual(frame(0,.46,true),idle,'Reduced motion keeps both boots at rest');
  }

  // A held guard deflects the edge before it enters the camera. Sample
  // the full recovery, including the peak of the secondary wrist motion.
  const actor={art:'orc',x:0,y:0,size:1.95,attack:'Slam',outcome:'block'};
  const blade=[];
  indices.forEach((j,i)=>{if(bones[j]===2)blade.push(i*8+1);});
  assert(blade.length);
  for(let frame=0;frame<46;frame++){
    actor.recovery=.46-frame*.01;
    const [front,rear]=draw(actor,0,.91+frame*.01,false,0,low);
    const reach=Math.max(...blade.map(i=>-(i<front.data.length?front.data[i]:rear.data[i-front.data.length])));
    assert(reach<1.45,'Leave at least half a metre clear at the 1.95 m guard distance');
  }
}
