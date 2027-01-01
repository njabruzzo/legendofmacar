'use strict';
const assert=require('node:assert/strict');
const view=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const pose=view.slice(view.indexOf('    function pose(m,z,'),view.indexOf('    function animal(m,z)'));
const mobs=view.indexOf('    for(const m of g.mobs)if(visible(m)){');
const recovery=view.indexOf('      const effectRecovery=attackEffectRecovery(m);',mobs);
assert(mobs>=0&&recovery>mobs,'Expected living pose before recovery effects');
const living=view.slice(mobs,recovery);
const render=new Function('g','quiet','p','quad','card','dist','clamp','root',`
  const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw),t=quiet?0:g.time,source={floorAt:()=>0};
  const visible=()=>true,shadow=()=>{},swingArc=()=>{},animal=()=>false,miniature=()=>false,rigged=()=>false;
  ${pose}
  ${living}
    if(g.readContact)g.readContact(proceduralContact);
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

// The default painting uses pose(), not the optional fighter rig in GiantClose.
// A level approach and a tracked Slam must leave room above the giant's head.
for(const distance of [1.692,1.73,2.195,3.1,4.9])for(const quiet of [false,true]){
  const p={x:0,y:0,yaw:0};
  for(let i=0;i<=46;i++){
    const m={key:'firegiant',art:'giant',size:3.1,x:0,y:-distance,mode:'chase',phase:5,
      hp:53,attack:'Slam',duration:.58,wind:.58*(1-i/46),recovery:i===46 ? .46 : 0};
    let corners;
    render({time:i/60,mobs:[m]},quiet,p,(_,a,b,c,d)=>{corners=[a,b,c,d];},()=>{},
      (a,b)=>Math.hypot(a.x-b.x,a.y-b.y),(v,lo,hi)=>Math.max(lo,Math.min(v,hi)));
    const [a,b,c,d]=corners;
    assert.equal(a[2],.018);
    assert.equal(b[2],.018);
    if(distance===4.9&&quiet)assert.equal(c[2]-a[2],m.size,'Full size beyond melee');
    for(const pitch of [0,Math.atan2(m.size*.56-1.46,distance)]){
      for(const [x,y,z] of [c,d]){
        const depth=-y*Math.cos(pitch)+(z-1.46)*Math.sin(pitch);
        const up=(z-1.46)*Math.cos(pitch)+y*Math.sin(pitch);
        assert(.93*Math.abs(x)<depth,'Painted weapon stays inside the sides');
        assert(1.74*up<.94*depth,'Painted giant needs headroom at '+distance+' m');
      }
    }
  }
}

// The Matron and Priestess use the same portrait. Their spells must stay
// attached to its hand rather than occupying the plane of their faces.
for(const key of ['drowMatron','drowPriestess'])for(const quiet of [false,true]){
  const boss=key==='drowMatron',p={x:0,y:0,yaw:0};
  for(const state of ['cast','ward','unassisted','spent']){
    const m={key,x:0,y:-2.3,size:boss?3.4:2,art:'matron',phase:1,hp:2,max:32,
      casting:state==='cast',wind:state==='cast' ? .32 : 0};
    const g={mobs:[m],time:1,galleryStrike:state==='ward',floor:{gallerySpent:state!=='unassisted'}};
    let corners;
    const lights=[];
    render(g,quiet,p,(_,a,b,c,d)=>{corners=[a,b,c,d];},
      (name,pt,z,h,w,tone,push)=>lights.push({name,x:pt.x,z:z+h/2,push}),
      (a,b)=>Math.hypot(a.x-b.x,a.y-b.y),(v,lo,hi)=>Math.max(lo,Math.min(v,hi)),
      {L5:{MATRON:{levitateBelowHpFraction:.3}}});
    const [a,b,,d]=corners;
    assert.equal(a[2]>.14,boss&&['ward','unassisted'].includes(state));
    if(a[2]>.14)assert(lights.some(l=>l.name==='aura'&&l.push<0),'Hover glow behind hem');
    assert.equal(lights.some(l=>l.name==='glare'),boss&&state==='ward');
    assert(.5-.87*(d[2]-1.46)/(-d[1])>.015,'Crown stays in frame');
    if(m.casting){
      const hand=lights.find(l=>l.name==='aura');
      const x=a[0]+(b[0]-a[0])*319/420+(d[0]-a[0])*(1-212/450);
      const z=d[2]-(d[2]-a[2])*212/450;
      assert(hand.push>0&&Math.hypot(x-hand.x,z-hand.z)<1e-7);
    }
  }
}

// Reconstruct the painted scepter and crown, including camera-relative
// shearing. The flight trail must point at the current waypoint even when
// the north exit itself is around a corner.
for(const quiet of [false,true])for(const yaw of [0,.8])for(const d of [2.2,3.2,4.7]){
  const sn=Math.sin(yaw),cs=Math.cos(yaw);
  for(const state of ['cast','flight','cornered','mage']){
    const mage=state==='mage',casting=mage||state==='cast';
    const m={x:sn*d,y:-cs*d,size:3.4,art:mage?'emberLord':'goblinKing',phase:2,
      casting,wind:casting ? .29 : 0,attack:casting?'Cast':null};
    if(state==='flight')m.flee={x:m.x,y:m.y-7,delay:.41};
    const g={time:2,mobs:[m],flightWaypoint:()=>({x:m.x+4,y:m.y})};
    const trail=[],lights=[];
    let sprite;
    render(g,quiet,{x:0,y:0,yaw},(name,...points)=>{
      if(name==='plain')trail.push(points[3]);
      if(name===m.art)sprite=points;
    },(name,pt,z,h,w,tone,push)=>{
      if(push>0)lights.push({name,w,at:[pt.x,pt.y,z+h/2]});
    },(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),(v,lo,hi)=>Math.max(lo,Math.min(v,hi)));
    const [a,b,,top]=sprite;
    const onPixel=(u,v)=>lights.some(l=>Math.hypot(...a.map((x,i)=>
      x+(b[i]-x)*u/420+(top[i]-x)*(1-v/420)-l.at[i]))<1e-7);
    if(!mage){
      assert.equal(a[2],.018);
      assert(.5-.87*(top[2]-1.46)/d>.01,'Crown in view');
    }
    if(casting){
      assert.equal(lights.length,1);
      assert.equal(lights[0].name,mage?'aura':'glare');
      assert(lights[0].w<=m.size*.31);
      assert(mage?onPixel(210,210):onPixel(365,49));
    }
    if(m.flee){
      assert(onPixel(164,24)&&onPixel(201,11)&&onPixel(240,22));
      assert(trail.length>=6&&trail.every(([x,y])=>x>m.x&&x<=m.x+4&&y===m.y));
    }else assert.equal(trail.length,0);
    if(state==='cornered')assert.equal(lights.length,0);
  }
}

// At the pool edge Macar can face the Lord at body contact. The flare
// must neither change the apparent scale nor move the warning off his palms.
for(const quiet of [false,true])for(const yaw of [0,.79]){
  const sn=Math.sin(yaw),cs=Math.cos(yaw),p={x:0,y:0,yaw};
  let lastHeight=0,lastExtent=Infinity;
  for(let step=61;step<=500;step++){
    const distance=step/100;
    const m={x:sn*distance,y:-cs*distance,size:3.4,art:'ember',phase:1,mode:'chase'};
    function frame(){
      let corners;
      const lights=[];
      render({mobs:[m],time:1},quiet,p,(_,a,b,c,d)=>{corners=[a,b,c,d];},
        (key,o,z,h)=>key!=='attack'&&lights.push([o.x,o.y,z+h/2]),
        (a,b)=>Math.hypot(a.x-b.x,a.y-b.y),(v,lo,hi)=>Math.max(lo,Math.min(v,hi)));
      const [a,b,,d]=corners;
      const pixel=(u,v)=>a.map((n,i)=>n+(b[i]-n)*u/412+(d[i]-n)*(1-v/401));
      assert.equal(a[2],.018,'Feet planted');
      const [x,y,z]=pixel(227,68),depth=x*sn-y*cs;
      for(const pitch of [0,Math.atan2(.56*m.size-1.46,distance)]){
        const up=(z-1.46)*Math.cos(pitch)-depth*Math.sin(pitch);
        const forward=depth*Math.cos(pitch)+(z-1.46)*Math.sin(pitch);
        const screen=.5-.87*up/forward;
        assert(screen>.14&&screen<.85,'Lord’s eyes visible at '+distance);
      }
      const palms=[[57,190],[367,207]];
      assert.equal(lights.length,m.flare?2:m.casting?1:0);
      lights.forEach((pt,i)=>assert(Math.hypot(...pixel(...palms[i]).map((n,j)=>n-pt[j]))<1e-8));
      return corners;
    }
    const idle=frame();
    m.flare={duration:1.3,remaining:.6};
    assert.deepEqual(frame(),idle);
    const height=idle[3][2]-idle[0][2];
    assert(height/distance<lastExtent,'Always grows on approach');
    if(lastHeight)assert(Math.abs(height-lastHeight)<.005,'No abrupt change in scale');
    if(distance>=4.9)assert.equal(height,m.size);
    lastHeight=height;lastExtent=height/distance;
    delete m.flare;
    Object.assign(m,{wind:.34,casting:true,attack:'Cast'});
    frame();
    Object.assign(m,{wind:0,casting:false,attack:'Slam',recovery:.46});
    frame();
  }
}

// Loading can draw once before cleanup transfers a defeat to the body list.
for(const hp of [0,-1,1])for(const quiet of [true,false]){
  const p={x:0,y:0,yaw:0};
  const m={x:0,y:-3,art:'undying',size:3.4,phase:0,mode:'chase',hp,attack:'Sweep',runeGuard:1};
  let sprites=0,marks=0;
  render({time:0,mobs:[m]},quiet,p,()=>sprites++,()=>marks++,
    (a,b)=>Math.hypot(a.x-b.x,a.y-b.y),(v,lo,hi)=>Math.max(lo,Math.min(v,hi)));
  assert.equal(sprites>0,hp>0,'Only a living King stands on the first frame');
  assert.equal(marks>0,hp>0,'A defeated King must not show rune guard');
}

// The painted Fire Giant's stagger cue and blade follow the moving sprite,
// including the low close stance, full impact and recoil.
for(const yaw of [0,.8])for(const quiet of [false,true])for(const distance of [1.7,2.195,3.5,5]){
  const p={x:0,y:0,yaw};
  for(const recovery of [0,.46,.17])for(const stagger of [0,.6]){
    const m={key:'firegiant',art:'giant',size:3.1,hp:12,phase:1,mode:'chase',attack:'Slam',
      x:Math.sin(yaw)*distance,y:-Math.cos(yaw)*distance,recovery,stagger};
    const glows=[];
    let corners,contact;
    render({time:2,mobs:[m],readContact:pt=>{contact=pt;}},quiet,p,
      (key,a,b,c,d)=>{if(key==='giant')corners=[a,b,c,d];},
      (key,pt,z,h)=>{if(key==='glare')glows.push([pt.x,pt.y,z+h/2]);},
      (a,b)=>Math.hypot(a.x-b.x,a.y-b.y),(v,lo,hi)=>Math.max(lo,Math.min(v,hi)));
    const [a,b,,top]=corners;
    const onPixel=(u,v,pt)=>Math.hypot(...a.map((x,i)=>
      x+(b[i]-x)*u/423+(top[i]-x)*(1-v/466)-pt[i]))<1e-7;
    assert.equal(glows.length,stagger?1:0,'Exactly one stagger cue while stunned');
    if(stagger)assert(onPixel(226,24,glows[0]),'Stagger cue follows hair');
    if(recovery&&!quiet){
      assert(contact&&onPixel(140,244,[contact.x,contact.y,contact.z]),'Contact follows the painted blade');
    }
  }
}
