'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const pose=source.slice(source.indexOf('    function pose(m,z,'),source.indexOf('    function animal(m,z)'));
const draw=new Function('m','p','quiet','quad','card',`
  const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw),t=.45;
  const dist=(m,p)=>Math.hypot(m.x-p.x,m.y-p.y),clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  ${pose}
  return pose(m,.018,quiet?0:.075,quiet?1:1.12,1,{x:0,y:0},1);
`);

for(const yaw of [0,.78,Math.PI])for(const quiet of [false,true]){
  const p={x:0,y:0,yaw},m={x:1.95*Math.sin(yaw),y:-1.95*Math.cos(yaw),key:'orcChief',art:'warlord',size:3.4};
  function render(state){
    let corners;
    const effects=[];
    draw({...m,...state},p,quiet,(_,a,b,c,d)=>{corners=[a,b,c,d];},(key,pt,z,h,w)=>{
      effects.push({key,centre:[pt.x,pt.y,z+h/2],w});
    });
    const [a,b,,d]=corners;
    const pixel=(u,v,w,h)=>a.map((x,i)=>x+(b[i]-x)*u/w+(d[i]-x)*(1-v/h));
    function anchored(index,key,...uv){
      const effect=effects[index];
      assert.equal(effect.key,key);
      assert(Math.hypot(...pixel(...uv).map((x,i)=>x-effect.centre[i]))<1e-6);
    }
    return {effects,pixel,anchored};
  }
  const start=render({roar:.8}),end=render({roar:.1});
  start.anchored(0,'battleCry',240,92,436,392);
  const eye=start.pixel(225,60,436,392);
  assert(.5-.87*(eye[2]-1.46)/1.95>.20,'Chief eyes clear the tracking panel');
  assert.equal(start.effects[0].w<end.effects[0].w,!quiet);
  const shaman={key:'orcShaman',art:'seer',size:1.95};
  const cast=render({...shaman,blessCast:.91}),release=render({...shaman,blessCast:.05});
  cast.anchored(0,'blessing',60,74,363,355);
  cast.anchored(2,'glare',276,22,363,355);
  cast.anchored(3,'glare',303,22,363,355);
  assert.equal(cast.effects[0].w>release.effects[0].w,!quiet);
  render({blessed:1}).anchored(1,'blessing',251,187,436,392);
  render({...shaman,blessed:1}).anchored(1,'blessing',213,197,363,355);
  render({art:'guard',key:'orcGuard',size:1.95,blessed:1}).anchored(1,'blessing',325,192,418,387);
  assert.equal(render({...shaman,blessCast:0}).effects.length,0);
  assert.equal(render({fallenAt:0,roar:.7,blessed:1}).effects.length,0);
}
