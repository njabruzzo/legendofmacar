'use strict';
const assert=require('node:assert/strict');
const {source,compileRig}=require('./FighterFixture');
function section(first,last){
  const a=source.indexOf(first),b=source.indexOf(last,a);
  assert(a>=0&&b>a);
  return source.slice(a,b);
}
// Run the production camera, fighter, recovery and billboard code on a flat floor.
const draw=compileRig('p','renderer','contacts','g','quiet','quad',`
  const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw),Z=1.46,t=1,style='Prototype';
  const camera=p,pitch=p.pitch,w=p.w,h=p.h,chase=null,opening=0,openingTilt=.42;
  const source={floorAt:()=>0},root={};
  const visible=()=>true,animal=()=>false,miniature=()=>false,shadow=()=>{},swingArc=()=>{};
  const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
  ${section('    const sh=Math.sin(pitch),ch=Math.cos(pitch);','    const seen=sight(')}
  ${section('    const card=billboard.bind(null,quad);','    function shadow(')}
  ${section('    const rigged=m=>','    for(const m of g.corpses')}
  ${section('    for(const m of g.mobs)if(visible(m)){','    for(const b of g.shots)')}
  return fy;
`);
for(const soft of [false,true])for(const yaw of [0,1.3])
for(const art of ['orc','guard','warlord','sergeant','chieftain']){
  const sn=Math.sin(yaw),cs=Math.cos(yaw),p={x:0,y:0,yaw,pitch:0};
  const m={art,hp:12,mode:'chase',phase:1,attack:'Slam',outcome:'hit',
    yaw:yaw+Math.PI,hits:0,recovery:.46};
  const cache=new WeakMap();
  // Close thrust below the frame, upward look, wide guard, then visible thrusts.
  for(const [size,d,pitch,visible,w=480,h=270] of [[1.95,1.6,0,false],[1.95,2.1,.12,false],
    [1.95,1.8,0,false],[1.95,1.8,0,false,568,320],[1.95,1.8,0,false,568,321],
    [1.95,1.8,0,false,640,360],[1.95,1.8,0,false,1031,580],[1.95,1.8,0,false,1031,581],
    // The hurt tilt and hit billboard push put the guard behind the compact action bar.
    [1.95,2.21,.34*.062,false,1031,580],[1.95,2.21,.34*.062,true,1031,581],
    [1.95,2.21,-.27,true,1031,580],
    [1.95,1.8,0,false,1280,720],[1.95,1.8,-.05,false],[2.7,1.6,0,false],
    [1.95,2.1,0,false],[1.95,2.21,0,false],[1.95,2.21,-.27,true],[1.95,1.8,-.4,true],[2.7,2.1,0,true]]){
    Object.assign(m,{size,x:sn*d,y:-cs*d,hits:m.hits+1});
    Object.assign(p,{pitch,w,h});
    const caps=[],cards=[];
    function emit(k,a,b,c,e,tone){
      if(k==='iron'&&a===e&&tone[0]===1.5)caps.push(a);
      if(k==='attack')cards.push(a.map((v,i)=>(v+c[i])/2));
    }
    const frame=quiet=>draw(p,{soft},cache,{mobs:[m]},quiet,emit);
    const fy=frame(false);
    const label=JSON.stringify({art,size,d,pitch,yaw,soft,w,h});
    assert.equal(cards.length,1,label);
    const leader=art==='sergeant'||art==='chieftain';
    const blade=visible&&leader;
    const raised=leader&&!blade&&size===1.95&&h<=580;
    const range=d-Math.min(.76,d*.4),offset=Math.min(.31,size*.16);
    const expected=blade?caps[0].map((v,i)=>.84*(v+.06*(caps[1][i]-v))+(i===2?.16*1.46:0)):
      [sn*range-cs*offset,-cs*range-sn*offset,size*(raised?.66:.53)];
    // The hit billboard is pushed .05 toward Macar after contact selection.
    expected[0]-=.05*sn;expected[1]+=.05*cs;
    assert(Math.hypot(...cards[0].map((v,i)=>v-expected[i]))<1e-9,label);
    if(raised&&(pitch===0||pitch===.34*.062)){
      // Project the actual flash centre above the bottom 70px reserved for touch controls.
      const [x,y,z]=cards[0],along=x*sn-y*cs,dz=z-1.46;
      const sh=Math.sin(pitch),ch=Math.cos(pitch),depth=along*ch+dz*sh;
      const screenY=h*.5*(1-(dz*ch-along*sh)*fy/depth);
      assert(screenY>0&&screenY<h-70,label+' flash centre at '+screenY);
    }
    frame(true);
    assert.equal(cards.length,1,'Quiet mode '+label);
  }
}
