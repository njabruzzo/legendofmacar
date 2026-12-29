'use strict';
const assert=require('node:assert/strict');
const {source,compileRig}=require('./FighterFixture');
function section(first,last){
  const a=source.indexOf(first),b=source.indexOf(last,a);
  assert(a>=0&&b>a);
  return source.slice(a,b);
}
// Exercise the actual Prototype mesh, perspective, recovery cache and cards.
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
const hurt=.34*.062;
for(const soft of [false,true])for(const yaw of [0,1.3])
for(const outcome of ['hit','block','parry']){
  const sn=Math.sin(yaw),cs=Math.cos(yaw),cache=new WeakMap();
  const m={key:'kobold',art:'kobold',hp:8,size:1.4,mode:'chase',phase:0,
    attack:'Sweep',outcome,yaw:yaw+Math.PI,hits:0};
  for(const [d,pitch,w,h,blade] of [
    [2.2,-.28,640,360,true],[1.8,-.42,640,360,true],
    [1.8,0,1280,720,false],[2.2,0,640,360,false],
    [1.3,0,480,270,false],[1.3,hurt,480,270,false],
    [1.4,0,480,270,false],[1.4,hurt,480,270,false],
    [1.6,hurt,480,270,false],[1.8,hurt,568,320,false]
  ]){
    const p={x:0,y:0,yaw,pitch,w,h};
    Object.assign(m,{x:sn*d,y:-cs*d,hits:m.hits+1,recovery:.46});
    const label=JSON.stringify({soft,yaw,outcome,d,pitch,w,h});
    const caps=[],cards=[];
    function emit(k,a,b,c,e,tone){
      if(k==='iron'&&a===e&&tone.join(',')==='1.5,1.4,1.2')caps.push(a);
      // Parry also emits thin glare rays around the central aura.
      if(k===({hit:'attack',block:'glare',parry:'aura'})[outcome])
        cards.push(a.map((v,i)=>(v+c[i])/2));
    }
    const frame=quiet=>draw(p,{soft},cache,{mobs:[m]},quiet,emit);
    frame(true);
    assert.equal(cards.length,0,'Quiet '+label);
    caps.length=0;
    const fy=frame(false);
    assert.equal(cards.length,1,label);
    const [hand,tip]=caps;
    assert(hand&&tip,'Expected iron blade caps '+label);
    const [x,y,z]=cards[0];
    const push=outcome==='hit'?.05:0;
    if(blade){
      // Six percent from the guard, then inset toward the camera by 16%.
      const expected=hand.map((v,i)=>.84*(v+.06*(tip[i]-v))+(i===2?.16*1.46:0));
      assert(Math.hypot(x+sn*push-expected[0],y-cs*push-expected[1],z-expected[2])<1e-9,
        'Detached from guard '+label);
    }else{
      // Keep the fallback centered on the upper body. Inset by 36% to clear the helmet
      // before the hit card moves another .05 m toward the camera.
      const depth=.64*d-push,height=.64*m.size*.85+.36*1.46;
      assert(Math.hypot(x-sn*depth,y+cs*depth,z-height)<1e-9,
        'Off-center fallback '+label);
    }
    const along=x*sn-y*cs,dz=z-1.46,sh=Math.sin(pitch),ch=Math.cos(pitch);
    const depth=along*ch+dz*sh;
    const screenY=h*.5*(1-(dz*ch-along*sh)*fy/depth);
    assert(depth>0&&screenY>0&&screenY<h-70,'Hidden contact at '+screenY+' '+label);
    const frozen={...cache.get(m)};
    assert.equal(frozen.hit,m.hits,'New strike '+label);
    m.recovery=.39;
    frame(false);
    assert.deepEqual(cache.get(m),frozen,'Recoil moved contact '+label);
  }
}
