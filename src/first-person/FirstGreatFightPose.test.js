'use strict';
const assert=require('node:assert/strict');
const {source,compileRig}=require('./FighterFixture');
const start=source.indexOf('function fighter(');
const load=compileRig('quad','p','renderer',source.slice(start,source.indexOf('for(const m of g.corpses',start))+';return fighter');
for(const soft of [false,true])for(const quiet of [false,true]){
  const caps=[];
  const draw=load((key,a,b,c,d)=>{if(key==='iron'&&a===d)caps.push(a);},{x:0,y:-2},{soft});
  function pose(fields,wind=0,strike=0){
    caps.length=0;
    const contact=draw({art:'skeleton',key:'fangedSkeleton',size:1/.88,x:0,y:0,yaw:0,
      hp:12,chapelDuel:true,skeletonGuard:true,...fields},0,0,wind,strike,0,0,0,quiet);
    const [h,t]=caps;
    assert.ok(Math.abs(Math.hypot(...t.map((v,i)=>v-h[i]))-.43)<1e-9);
    for(const [i,k] of ['x','y','z'].entries())
      assert.ok(Math.abs(contact[k]-h[i]*.43-t[i]*.57)<1e-9);
    return t;
  }
  assert.ok(pose({})[0]<-.15,'guard crosses midline');
  assert.ok(pose({counterWindow:.35})[2]<.4,'counter opening drops the blade');
  for(const wind of quiet?[0]:[0,.25,.8]){
    assert.ok(pose({wind:.5,attack:'Sweep'},wind)[0]>.75,'sweep winds wide');
    assert.ok(pose({wind:.5,attack:'Slam'},wind)[2]>1.3,'heavy rises overhead');
  }
  for(const attack of ['Slam','Sweep']){
    const m={attack,wind:.01};
    assert.deepEqual(pose(m,0,1),pose({...m,chapelDuel:false},0,1));
    for(let j=0;j<=20;j++)pose(m,1-j/20,j/20);
  }
}
