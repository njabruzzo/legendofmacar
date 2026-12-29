'use strict';
const assert=require('node:assert/strict');
require('./Figures');
const {source,compileRig}=require('./FighterFixture');
function section(first,last){
  const a=source.indexOf(first),b=source.indexOf(last,a);
  assert(a>=0&&b>a);
  return source.slice(a,b);
}
// Draw the real curved weapon and recovery card through the normal model path.
const draw=compileRig('p','renderer','contacts','g','quiet','quad','style',`
  const root=globalThis,figures=[],sn=Math.sin(p.yaw),cs=Math.cos(p.yaw),Z=1.46,t=g.time;
  const camera=p,pitch=p.pitch,w=p.w,h=p.h,chase=null,opening=0,openingTilt=.42;
  const source={floorAt:()=>0},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const visible=()=>true,animal=()=>false,shadow=()=>{},swingArc=()=>{};
  const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
  ${section('    const sh=Math.sin(pitch),ch=Math.cos(pitch);','    const seen=sight(')}
  ${section('    const card=billboard.bind(null,quad);','    function shadow(')}
  ${section('    function miniature(', '    // Recruitment replaces')}
  ${section('    const rigged=m=>','    for(const m of g.corpses')}
  ${section('    for(const m of g.mobs)if(visible(m)){','    for(const b of g.shots)')}
  return fy;
`);
const hurt=.34*.062;
for(const soft of [false,true])for(const style of ['Hybrid','Prototype'])
for(const yaw of [0,1.3])for(const outcome of ['hit','block','parry']){
  const sn=Math.sin(yaw),cs=Math.cos(yaw),cache=new WeakMap();
  const m={key:'goblin',art:'goblin',hp:5,size:1.48,phase:1.2,attack:'Sweep',outcome,yaw:yaw+Math.PI,hits:0};
  for(const [d,pitch,w,h,low,flank=false] of [
    [1.3,hurt,480,270,true],[1.64,0,640,360,true],[1.5,hurt,960,540,true],
    [1.5,-.38,480,270,false],[2.2,hurt,640,360,false],[1.3,hurt,1280,720,true],[1.8,hurt,1280,720,false],
    [1.3,-.18,640,360,true,true],
    [1.3,0,320,568,false],[1.3,-.38,320,568,false],[1.8,-.38,320,568,false]
  ]){
    const p={x:0,y:0,yaw,pitch,w,h},label=JSON.stringify({style,soft,yaw,outcome,d,pitch,w,h,flank});
    const bearing=yaw+(flank?.8:0);
    Object.assign(m,{x:Math.sin(bearing)*d,y:-Math.cos(bearing)*d,yaw:bearing+Math.PI+(flank?1:0),hits:m.hits+1,recovery:.46});
    const cards=[],key={hit:'attack',block:'glare',parry:'aura'}[outcome];
    const frame=quiet=>draw(p,{soft},cache,{mobs:[m],time:2},quiet,(k,a,b,c)=>{
      if(k===key)cards.push(a.map((v,i)=>(v+c[i])/2));
    },style);
    frame(true);
    assert.equal(cards.length,0,'Quiet '+label);
    const fy=frame(false),tip=globalThis.MacarFigures.contact(m);
    assert.equal(cards.length,1,label);
    const push=outcome==='hit'?.05:0;
    const blade=[.84*tip.x-sn*push,.84*tip.y+cs*push,.84*tip.z+.16*1.46];
    function screenY([x,y,z]){
      const along=sn*x-cs*y,dz=z-1.46,c=Math.cos(pitch),s=Math.sin(pitch);
      return h*.5*(1-fy*(dz*c-along*s)/(along*c+dz*s));
    }
    const screenX=([x,y,z])=>w/2+h/2*fy*(cs*x+sn*y)/
      ((sn*x-cs*y)*Math.cos(pitch)+(z-1.46)*Math.sin(pitch));
    const outside=screenX(blade)<0||screenX(blade)>w||screenY(blade)<0||screenY(blade)>h;
    if(w<h){
      assert.equal(fy,.88,'Portrait field of view');
      assert.equal(screenX(blade)>w,d===1.3,'Portrait blade '+label);
    }
    const fallback=!flank&&(outside||outcome==='hit'&&low);
    if(flank&&outcome==='hit'){
      // The committed swing reaches back into view, but the camera push
      // takes the hood centre just beyond the right edge.
      const hood=[.64*m.x-sn*push,.64*m.y+cs*push,.64*m.size*.85+.36*1.46];
      assert(screenX(hood)>w&&screenX(blade)>0&&screenX(blade)<w&&screenY(blade)<h,label);
    }
    if(outcome==='hit')assert.equal(screenY(blade)>h-70,low,'Blade projection '+label);
    const expected=fallback?[sn*(.64*d-push),-cs*(.64*d-push),.64*m.size*.85+.36*1.46]:blade;
    assert(cards[0].every((v,i)=>Math.abs(v-expected[i])<1e-8),'Sweep centre '+label);
    if(fallback)assert(screenX(cards[0])>0&&screenX(cards[0])<w&&screenY(cards[0])<h-70,'Clear actions '+label);
    const first=cache.get(m);
    assert.equal(first.hit,m.hits);
    m.recovery=.34;
    frame(false);
    assert.notDeepEqual(globalThis.MacarFigures.contact(m),tip,'Blade recoils '+label);
    assert.strictEqual(cache.get(m),first,'Frozen impact '+label);
    assert.deepEqual(cards[1],cards[0],'Frozen card '+label);
  }
}
