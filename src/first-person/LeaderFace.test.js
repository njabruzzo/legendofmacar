'use strict';
const assert=require('node:assert/strict');
const {source,compileRig}=require('./FighterFixture');
const start=source.indexOf('    const rigged=m=>');
const end=source.indexOf('    for(const m of g.corpses',start);
assert(start>=0&&end>start);
const build=compileRig('style','renderer','p','quad',source.slice(start,end)+';return fighter');

function area(a,b,c){
  const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((v,i)=>v-a[i]);
  return .5*Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u);
}
for(const soft of [false,true])for(const yaw of [0,1.3,-2.6])
for(const [wind,strike,hit,quiet] of [[0,0,0,false],[.8,0,0,false],[0,.7,.6,false],[0,0,.6,true]]){
  const sn=Math.sin(yaw),cs=Math.cos(yaw),size=1.95,H=.88*size;
  const chest=-.10*wind+.14*strike-(quiet?0:.10*hit);
  // Undo translation, facing and recoil before comparing the two silhouettes.
  function local([x,y,z]){
    x-=3;y-=5;
    return [(cs*x+sn*y)/H,(sn*x-cs*y)/H-chest,(z-.018)/H];
  }
  function head(art){
    const faces=[];
    const fighter=build('Prototype',{soft},{x:3,y:3},(material,a,b,c,d,tone)=>{
      if(material!=='plain')return;
      const points=[a,b,c,d].map(local);
      if(points.every(([x,y,z])=>z>.75&&Math.abs(x)<.25&&Math.abs(y)<.2))
        faces.push({points,tone});
    });
    fighter({art,x:3,y:5,yaw,size,attack:'Slam'},.018,0,wind,strike,hit,0,0,quiet);
    return faces;
  }
  const orc=head('orc');
  assert(orc.length>0&&orc.every(f=>f.points.every(([x,y])=>Math.hypot(x,y)<.12)));
  for(const art of ['sergeant','chieftain']){
    const kobold=art==='chieftain',label=JSON.stringify({art,soft,yaw,wind,strike,hit,quiet});
    const faces=head(art);
    const eye=(kobold?[1.78,.47,.07]:[1.65,.82,.1]).map((v,i)=>v*(i?1-.48*hit:1+.6*hit));
    const eyes=faces.filter(f=>f.tone.every((v,i)=>Math.abs(v-eye[i])<1e-9));
    assert.equal(eyes.length,2,label);
    const vertices=faces.flatMap(f=>f.points);
    const near=(a,b)=>Math.abs(a-b)<1e-9;
    for(const side of [-1,1]){
      assert(eyes.some(f=>f.points.every(([x,y,z])=>side*x>0&&y>.1&&z>.87&&z<.92)),label);
      assert(vertices.some(([x,y])=>near(x,side*(kobold?.178:.216))&&y<0),label);
    }
    assert(vertices.some(([x,y,z])=>near(x,0)&&near(y,kobold?.154:.15)&&z<.87),label);
    for(const {points:[a,b,c,d]} of faces)assert(area(a,b,c)+area(a,c,d)>1e-7,label);
  }
}
