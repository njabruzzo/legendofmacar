'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const code=source.slice(source.indexOf('    function fighter('),source.indexOf('    for(const m of g.corpses'));
const load=new Function('renderer','p','quad',code+';return fighter');
for(const soft of [true,false])for(const yaw of [0,.81,Math.PI/2,Math.PI,-.47]){
  const sn=Math.sin(yaw),cs=Math.cos(yaw);
  for(const [wind,strike] of [[0,0],[1,0],[0,1],[.48,.52]]){
    const y=-.10*wind+.14*strike;
    const head=[];
    const fighter=load({soft},{x:2,y:0},(key,...args)=>{
      if(key!=='plain')return;
      const color=args.pop();
      const local=args.map(([x,d,z])=>[x*cs+d*sn,x*sn-d*cs-y,z]);
      if(local.every(v=>v[2]>=.78))head.push({color,local});
    });
    fighter({art:'goblinKing',x:0,y:0,size:1/.88,yaw,attack:'Slam'},0,0,wind,strike);
    for(const side of [-1,1]){
      const face=head.filter(f=>f.local.every(v=>side*v[0]>=-1e-9));
      assert(face.some(f=>f.local.some(([x])=>x*side>.19)),'Pointed ear extends beyond helmet');
      assert(face.some(f=>f.color[0]>1&&f.local.every(([,d,z])=>d>.1&&z>.875&&z<.915)),'Visible amber eye');
      assert(face.some(f=>f.local.every(([,d,z])=>d>.12&&z<.87)&&f.color[2]>.5),'Lower tusk breaks the mouth line');
    }
    assert(head.some(f=>f.local.some(([,d,z])=>d>.14&&z>.85&&z<.9)),'Faceted nose projects clear of the face');
  }
}

// At the end of a collapse the head axis points straight forward.
// Check the projected area of both skin caps in the upright and fallen poses.
for(const soft of [true,false])for(const fall of [0,Math.PI/2]){
  const n=soft?6:8;
  for(const height of [.73,1.01]){
    let area=0;
    const fighter=load({soft},{x:0,y:2},(key,a,b,c,d)=>{
      if(key!=='plain')return;
      const cap=[a,b,c,d];
      if(cap.some(([,y,z])=>Math.abs((fall?-y:z)-height)>1e-8))return;
      const vertical=v=>fall?v[2]:v[1];
      area+=Math.abs((c[0]-a[0])*(vertical(d)-vertical(b))-
        (d[0]-b[0])*(vertical(c)-vertical(a)))/2;
    });
    fighter({art:'goblinKing',x:0,y:0,size:1/.88,yaw:0,fallenAt:fall?0:undefined},0,fall);
    const expected=n*.5*.115*.105*.55**2*Math.sin(2*Math.PI/n);
    assert(Math.abs(area-expected)<1e-8,'Head stays closed throughout collapse');
  }
}

// The cheek, nose and ear facets share the head's damage tint even when
// reduced motion suppresses the recoil. Keep the eye and tusk colors readable.
for(const soft of [true,false]){
  function skinColors(hit){
    const colors=[];
    const fighter=load({soft},{x:0,y:2},(key,a,b,c,d,color)=>{
      if(key==='plain'&&[a,b,c,d].every(p=>p[2]>=.78&&Math.abs(p[0])<.22)&&
        [a,b,c,d].some(([x,y,h])=>Math.abs(x)>.19&&h>.92||-y>.14&&h>.85||-y>.1&&h<.81)){
        colors.push(color);
      }
    });
    fighter({art:'goblinKing',x:0,y:0,size:1/.88,yaw:0},0,0,0,0,hit,0,0,true);
    return colors;
  }
  const idle=skinColors(0),flash=skinColors(1);
  assert(idle.length>=8,'Both ears, nose and cheeks have skin facets');
  assert.equal(flash.length,idle.length);
  idle.forEach((rgb,j)=>rgb.forEach((value,i)=>{
    assert(Math.abs(flash[j][i]-value*(i===0?1.6:.52))<1e-8,'All facial skin flashes on damage');
  }));
}
