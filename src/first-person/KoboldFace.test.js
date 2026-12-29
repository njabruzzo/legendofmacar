'use strict';
const assert=require('node:assert/strict');
const {source,compileRig}=require('./FighterFixture');
const start=source.indexOf('    function fighter('),end=source.indexOf('    for(const m of g.corpses',start);
assert(start>=0&&end>start);
const build=compileRig('p','quad','renderer',source.slice(start,end)+';return fighter');
const size=1.4,H=.88*size,near=(a,b)=>Math.abs(a-b)<1e-9;

for(const soft of [false,true])for(const yaw of [0,1.3])
for(const [strike,hit,fall] of [[0,0,0],[1,.5,0],[0,0,.55],[0,0,Math.PI/2]]){
  const sn=Math.sin(yaw),cs=Math.cos(yaw),eyes=[],head=[];
  let green=false;
  const fighter=build({x:0,y:-2},(key,a,b,c,d,tone)=>{
    if(key!=='plain')return;
    const color=rgb=>rgb.every((v,i)=>near(tone[i],v*(i?1-.48*hit:1+.6*hit)));
    const points=[a,b,c,d].map(([x,y,z])=>[(cs*x+sn*y)/H,(sn*x-cs*y)/H,(z-.018)/H]);
    if(color([1.65,.82,.1]))eyes.push(points);
    if(color([.36,.49,.24]))green=true;
    head.push(...points);
  },{soft});
  const m={art:'kobold',x:0,y:0,size,yaw,attack:'Sweep'};
  if(fall)m.fallenAt=0;
  const contact=fighter(m,.018,fall,0,strike,hit);
  assert.equal(eyes.length,2,'two amber eyes');
  assert(!green,'green skin showing under copper face');
  if(fall===Math.PI/2)assert(eyes.flat().every(([,y,z])=>y>.87&&z<.12),'eyes rotate down with the face');
  assert(head.every(([,,z])=>z>=-1e-9),'collapse clears the floor');
  if(fall)continue;
  const chest=.14*strike-.10*hit;
  for(const side of [-1,1]){
    assert(eyes.some(eye=>eye.every(([x,y,z])=>side*x>0&&y>chest+.1&&z>.87&&z<.93)));
    assert(head.some(([x,y])=>near(x,side*.16)&&y<chest),'ear fin');
  }
  assert(head.some(([,y,z])=>near(y,chest+.148)&&z<.85),'short muzzle');
  // Contact remains six percent of the way along the Sweep blade.
  const {x,y,z}=contact;
  assert(near((cs*x+sn*y)/H,.30-.45*strike+.06*(.15-.32*strike)));
  assert(near((sn*x-cs*y)/H,.52*strike+.06*(.13+.28*strike)));
  assert(near((z-.018)/H,.43+.10*strike+.06*(.46-.52*strike)));
}
