'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const start=source.indexOf('    function fighter(');
const end=source.indexOf('    for(const m of g.corpses',start);
const load=new Function('Math','quad','p','renderer',source.slice(start,end)+';return fighter');

const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const close=(a,b,label)=>assert.ok(Math.abs(a-b)<1e-8,label);
for(const soft of [false,true])for(const yaw of [0,Math.PI/2,Math.PI,-.7]){
  const N=soft?6:8;
  function sample(attack,wind=0,strike=0,fall=0){
    const stone=[],shaft=[],arm=[],knuckles=[];
    let faces=0,trig=0,min=Infinity;
    const math=Object.create(Math);
    for(const key of ['sin','cos'])math[key]=a=>{trig++;return Math[key](a);};
    const fighter=load(math,(material,a,b,c,d,tone)=>{
      faces++;
      min=Math.min(min,a[2],b[2],c[2],d[2]);
      if(material==='plain'&&tone[0]===.45&&tone[1]===.56)knuckles.push([a,b,c,d]);
      if(a!==d)return;
      // Ring caps share the center point. Separate the gold shaft caps
      // from crown points, and the faceted red gem from skin.
      if(material==='gold')shaft.push(a);
      if(material==='plain')(tone[0]>.8?stone:arm).push(a);
    },{x:2,y:0},{soft});
    fighter({art:'goblinKing',x:0,y:0,size:1/.88,yaw,attack,fallenAt:fall?0:undefined},
      0,fall,wind,strike);
    assert.equal(faces,soft?495:660,'Retain the crowned king face budget');
    assert.ok(trig<=2*N+8,'At most one additional sine and cosine for the wrist');
    assert.equal(stone.length,2*N,'The gemstone has facets on both sides');
    const head=stone[0].map((v,i)=>(v+stone[1][i])/2);
    const wrist=arm.at(-1),pommel=shaft.at(-2),top=shaft.at(-1);
    close(distance(wrist,pommel),.28,'The hand stays on the shaft');
    close(distance(wrist,top),.32,'The shaft does not stretch');
    close(distance(pommel,head),.63,'The head remains aligned with the grip');
    close(distance(wrist,head),.35,'The jewel rotates around the wrist');
    // Fingers must span the wrist and cover the shaft, not rotate independently
    // or disappear when the forearm pitches into the floor.
    assert.equal(knuckles.length,soft?4:8,'Four fingers curl around the shaft');
    const axis=top.map((v,i)=>(v-pommel[i])/.60);
    const along=knuckles.flat().map(point=>{
      const t=axis.reduce((sum,x,i)=>sum+x*(point[i]-wrist[i]),0);
      const radius=distance(point,wrist.map((v,i)=>v+t*axis[i]));
      assert.ok(radius>.039&&radius<.08,'Knuckles sit outside the haft and near the hand');
      return t;
    });
    assert.ok(Math.min(...along)<-.04&&Math.max(...along)>.04,'Grip spans the wrist');
    if(fall)assert.ok(min>=-1e-8&&min<.007,'The king falls to the ground without clipping');
    return {height:head[2],across:head[0]*Math.cos(yaw)+head[1]*Math.sin(yaw),
      forward:head[0]*Math.sin(yaw)-head[1]*Math.cos(yaw)};
  }
  const idle=sample('Slam'),raised=sample('Slam',1);
  const slam=sample('Slam',0,1),sweep=sample('Sweep',0,1);
  assert.ok(raised.height>idle.height+.20&&raised.across>idle.across+.30&&raised.forward<idle.forward,'Wind-up clears the shoulder');
  assert.ok(slam.forward>idle.forward+.15&&slam.height<idle.height-.36,'Slam descends in front');
  assert.ok(sweep.across<slam.across-.72&&sweep.height>slam.height+.17,'Sweep crosses higher');
  for(let i=1;i<=16;i++){
    const t=i/16;
    sample('Sweep',1-t,t);
    sample('Slam',0,0,t*Math.PI/2);
  }

  // Reproduce King Hall at the boss's full scale. The old head projected
  // past the camera at 2.52, filling most of the screen at slam impact.
  for(const d of [2.52,1.2])for(const attack of ['Slam','Sweep']){
    const sin=Math.sin(yaw),cos=Math.cos(yaw);
    let reach=-Infinity;
    const render=load(Math,(material,a,b,c,d,tone)=>{
      if((material==='gold'&&tone[0]===1.18)||(material==='plain'&&tone[0]>.8)){
        for(const [x,y] of [a,b,c,d])reach=Math.max(reach,x*sin-y*cos);
      }
    },{x:d*sin,y:-d*cos},{soft});
    for(let i=0;i<=16;i++){
      const t=i/16,impact=t*t*(3-2*t);
      const actor={art:'goblinKing',x:0,y:0,size:3.4,yaw,attack};
      render(actor,.018,0,Math.sin((.64+.36*t)*Math.PI/2)*(1-impact),impact);
      render(actor,.018,0,0,(1-t)**2);
    }
    assert.ok(reach>.6&&reach<d-.45,attack+' keeps the weapon clear at distance '+d);
  }
}
