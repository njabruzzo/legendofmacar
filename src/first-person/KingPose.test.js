'use strict';
const assert=require('node:assert/strict');
const view=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const pose=view.slice(view.indexOf('    function pose(m,z,'),view.indexOf('    function animal(m,z)'));
const living=view.slice(view.indexOf('    for(const m of g.mobs)if(visible(m)){'),view.indexOf('      if(m.recovery&&!m.casting&&!quiet)'));
const render=new Function('g','quiet','p','quad','card','dist','clamp',`
  const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw),t=g.time,source={floorAt:()=>0};
  const visible=()=>true,shadow=()=>{},swingArc=()=>{},animal=()=>false,miniature=()=>false,rigged=()=>false;
  ${pose}
  ${living}
  }
`);

// Head-on encounters at 16:9 and wider. Reconstruct positions from the
// emitted sprite corners rather than assuming a fixed world-space offset.
for(const yaw of [0,.8,Math.PI])for(const quiet of [false,true]){
  const sn=Math.sin(yaw),cs=Math.cos(yaw),p={x:0,y:0,yaw};
  for(const distance of [2.19,2.5,3.18,5]){
    for(const state of [
      {casting:true,wind:.26,attack:'Cast',runeGuard:1},
      {wind:.27,attack:'Sweep',runeGuard:1,flash:.24},
      {recovery:.46,attack:'Sweep',runeGuard:0},
      {recovery:.46,attack:'Slam',runeGuard:.1}
    ]){
      const m={x:sn*distance,y:-cs*distance,size:3.4,art:'undying',phase:2,mode:'chase',...state};
      const cards={};
      let corners;
      render({time:7.6,mobs:[m]},quiet,p,(_,a,b,c,d)=>{corners=[a,b,c,d];},
        (key,pt,z,h)=>{cards[key]=[pt.x,pt.y,z+h/2];},
        (a,b)=>Math.hypot(a.x-b.x,a.y-b.y),(v,lo,hi)=>Math.max(lo,Math.min(v,hi)));
      const [a,b,,d]=corners;
      const pixel=(u,v)=>a.map((value,i)=>value+(b[i]-value)*u/507+(d[i]-value)*(1-v/411));
      assert.equal(a[2],.018,'Hem stays on the ground');
      assert.deepEqual(!!cards.glare,m.runeGuard>0);
      if(m.runeGuard)assert(Math.hypot(...pixel(432,52).map((x,i)=>x-cards.glare[i]))<1e-8,'Guard on staff');
      if(m.casting)assert(Math.hypot(...pixel(176,185).map((x,i)=>x-cards.aura[i]))<1e-8,'Cast in palm');
      for(const [u,v] of [[260,90],[290,90],[432,52],[176,185]]){
        const [x,y,z]=pixel(u,v),depth=sn*x-cs*y;
        assert(Math.abs(x*cs+y*sn)*.93<depth,'Staff and hand stay in frame');
        const screenY=.5-.87*(z-1.46)/depth;
        assert(screenY>.04&&screenY<.92,'King stays visible at '+distance+' m');
        if(v===90)assert(screenY>.20,'Eyes below the centered tracking panel at '+distance+' m');
      }
    }
  }
}
