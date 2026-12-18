'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const start=source.indexOf('    function fighter(');
const build=new Function('renderer','quad',source.slice(start,source.indexOf('    for(const m of g.corpses',start))+';return fighter');

// Compare the sculpted head in its local frame. Turn, recoil and windup
// must carry the eye lights, cheekbones and teeth along with the skull.
for(const soft of [true,false])for(const key of ['skeleton','fangedSkeleton']){
  for(const yaw of [0,.74,Math.PI,-1.3]){
    const sn=Math.sin(yaw),cs=Math.cos(yaw);
    function capture(wind,strike,hit){
      const offset=-.10*wind+.14*strike-.10*hit;
      const faces=[];
      const fighter=build({soft},(material,a,b,c,d,color)=>{
        if(material!=='plain'&&material!=='bone')return;
        const local=[a,b,c,d].map(([x,y,z])=>[x*cs+y*sn,x*sn-y*cs-offset,z]);
        if(local.every(([x,d,z])=>Math.abs(d)<.15&&z>.79&&Math.abs(x)<.11))faces.push({local,color,material});
      });
      fighter({art:'skeleton',key,x:0,y:0,size:1/.88,yaw},0,0,wind,strike,hit);
      const points=faces.filter(f=>f.material==='bone').flatMap(f=>f.local);
      for(const side of [-1,1]){
        const eye=faces.find(({color,local})=>color[0]>1.5&&color[1]<.2&&local.every(([x])=>side*x>0));
        assert(eye&&eye.material==='plain'&&eye.local.every(([,d,z])=>d>.078&&d<.113&&z>.91&&z<.95),'Ember under brow');
        assert(points.some(([x,d,z])=>side*x>.088&&d>.045&&z<.91),'Projecting cheekbone');
        assert.equal(points.some(([x,d,z])=>side*x>.03&&d>.124&&z<.85),key==='fangedSkeleton','Extended canine');
      }
      assert(points.some(([,d,z])=>d<-.08&&z>.89),'Back of skull preserved');
      assert(points.some(([x,d,z])=>Math.abs(x)<.001&&d>.12&&z>.91),'Nasal bridge');
      return Math.min(...points.filter(([,d])=>d>.08).map(([,,z])=>z));
    }
    const idle=capture(0,0,0);
    const windup=capture(1,0,0),impact=capture(0,1,0),recovery=capture(0,.4,0);
    assert(windup<idle-.02,'Jaw opens in attack windup');
    assert(impact<windup,'Jaw stays open through contact');
    assert(recovery>impact&&recovery<idle,'Jaw closes progressively during recovery');
    assert.equal(capture(0,0,1),idle);
  }
}


// The eye light is combat feedback, not a permanent light on the corpse.
// The same plain facets fade with the collapse at both mesh detail levels.
for(const soft of [true,false])for(const key of ['skeleton','fangedSkeleton']){
  for(const yaw of [0,.74,Math.PI,-1.3])for(const direction of [yaw,yaw+Math.PI]){
    function light(fall,quiet=false,dead=true,wind=0,strike=0){
      const faces=[];
      const fighter=build({soft},(material,a,b,c,d,color)=>{
        if(material==='plain')faces.push(color[0]);
      });
      const actor={art:'skeleton',key,x:0,y:0,size:1/.88,yaw,fallDir:direction};
      if(dead)actor.fallenAt=0;
      fighter(actor,0,fall,wind,strike,0,0,0,quiet);
      assert(faces.length>0);
      return Math.max(...faces);
    }
    const alive=light(0,false,false);
    assert.equal(alive,soft?1.6:2,'Living eyes retain brightness');
    assert.equal(light(0,false,false,.8),alive,'Windup retains eye light');
    assert.equal(light(0,false,false,0,.9),alive,'Impact retains eye light');
    assert.equal(light(0),alive,'Collapse starts without a light discontinuity');
    let last=alive;
    for(let step=1;step<=8;step++){
      const next=light(Math.PI/2*step/8);
      assert(next<last,'Eye light fades progressively during collapse');
      last=next;
    }
    assert.equal(last,.022,'Settled corpse has only dark socket tones');
    assert.equal(light(Math.PI/2,true),last,'Reduced motion settles the eye light immediately');
  }
}
