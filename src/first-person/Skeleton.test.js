'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const code=source.slice(source.indexOf('const rigged='),source.indexOf('for(const m of g.corpses',source.indexOf('const rigged=')));
function render(key,fall=0,wind=0,strike=0,yaw=0,gait=0,lateral=0,soft=false,travelled=Math.PI/12.4){
  const stride=Math.sin(travelled*6.2)*.075;
  const points=[],m={x:0,y:0,art:'skeleton',key,size:1.8,yaw,travelled,
    moveForward:stride?gait/stride:0,moveSide:stride?lateral/stride:0};
  function quad(tex,a,b,c,d){points.push(...a,...b,...c,...d);}
  const load=new Function('quad','p','style','renderer',code+';return {fighter,rigged}');
  const api=load(quad,{x:0,y:2},'Hybrid',{soft});
  assert.ok(api.rigged(m));
  assert.ok(!load(quad,{},'Painted',{}).rigged(m));
  assert.ok(load(quad,{},'Hybrid',{soft:true}).rigged(m));
  assert.ok(load(quad,{},'Prototype',{soft:true}).rigged({...m,art:'orc'}));
  api.fighter(m,0,fall,wind,strike,0,gait,lateral);
  assert.ok(points.length>0&&points.every(Number.isFinite));
  return points;
}
const idle=render('skeleton');
assert.ok(render('fangedSkeleton').length>idle.length);
const span=(points,k)=>{
  const axis=points.filter((_,i)=>i%3===k);
  return Math.max(...axis)-Math.min(...axis);
};
assert.ok(span(render('skeleton',Math.PI/2),2)<span(idle,2)*.5);
assert.ok(span(render('skeleton',0,0,1),1)>span(idle,1));
assert.ok(span(render('skeleton',0,1),2)>span(idle,2));
assert.ok(Math.abs(span(render('skeleton',0,0,0,Math.PI/2),0)-span(idle,1))<1e-6);

const gait=new Function(code+';return fighterGait')();
const walking={walking:true,travelled:Math.PI/12.4,moveForward:1};
assert.ok(gait(walking,false)>.07,'Stride follows actual travel');
assert.equal(gait({...walking,walking:false},false),0,'Idle skeleton plants feet');
assert.equal(gait(walking,true),0,'Reduced motion plants feet');
assert.ok(gait({...walking,moveForward:-1},false)<-.07,'Backstep reverses stride');
assert.equal(gait({...walking,moveForward:0},false),0,'Strafe does not fake forward steps');
assert.match(source,/fighterGait\(m,quiet\),fighterGait\(m,quiet,m\.moveSide\?\?0\)/);

// Side steps use the resolved lateral direction and articulate both legs.
const strafing={...walking,moveForward:0,moveSide:1};
assert.ok(gait(strafing,false,strafing.moveSide)>.07,'Right strafe has a lateral stride');
assert.ok(gait(strafing,false,-1)<-.07,'Left strafe reverses the stride');
assert.equal(gait(strafing,true,1),0,'Reduced motion suppresses side steps');
assert.equal(gait({...strafing,walking:false},false,1),0,'Idle side steps stop');
const low=points=>{const out=[];for(let i=0;i<points.length;i+=3)if(points[i+2]<.22)out.push(...points.slice(i,i+3));return out;};
const wide=low(render('skeleton',0,0,0,0,0,.075));
const narrow=low(render('skeleton',0,0,0,0,0,-.075));
assert.ok(span(wide,0)>span(low(idle),0),'Lateral pose spreads the feet');
assert.ok(span(narrow,0)<span(low(idle),0),'Recovery pose gathers the feet without crossing');
const turned=low(render('skeleton',0,0,0,Math.PI/2,0,.075));
assert.ok(Math.abs(span(turned,1)-span(wide,0))<1e-6,'Side steps follow the skeleton heading');
assert.match(source,/fighterGait\(m,quiet,m\.moveSide\?\?0\)/);

// Opposing diagonal components must not lift both feet at once.
const floorHeight=points=>Math.min(...points.filter((_,i)=>i%3===2));
for(const key of ['skeleton','fangedSkeleton']){
  const ground=floorHeight(render(key));
  for(const [forward,sideways] of [[.075,-.04],[-.075,.04],[.04,-.075],[-.04,.075]]){
    const diagonal=render(key,0,0,0,0,forward,sideways);
    assert.ok(Math.abs(floorHeight(diagonal)-ground)<1e-6,'Diagonal stride keeps one foot grounded: '+key);
  }
}

// The lifted knee follows the foot during forward, side and diagonal steps.
// Joint centers occur in the generated mesh's end caps, so test geometry itself.
function hasJoint(points,x,y,z){
  const H=1.8*.88;
  for(let i=0;i<points.length;i+=3){
    if(Math.abs(points[i]-H*x)<1e-8&&Math.abs(points[i+1]+H*y)<1e-8&&Math.abs(points[i+2]-H*z)<1e-8)return true;
  }
  return false;
}
for(const key of ['skeleton','fangedSkeleton'])for(const [forward,lateral] of [[.075,0],[-.075,0],[0,.075],[0,-.075],[.04,-.075],[-.04,.075]]){
  const mesh=render(key,0,0,0,0,forward,lateral);
  for(const side of [-1,1]){
    const step=side*forward,sideStep=side*lateral;
    const lift=Math.max(0,side*Math.min(.075,Math.hypot(forward,lateral)))*.56;
    assert.ok(hasJoint(mesh,side*.09+sideStep*.32,.035+step*.5,.245+lift*.5),'Knee follows foot lift: '+key+' '+forward+' '+lateral+' '+side);
  }
}

// A collapsing sword must stay above the dungeon floor throughout the fall.
for(const key of ['skeleton','fangedSkeleton'])for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
  for(let step=0;step<=40;step++){
    const mesh=render(key,Math.PI/2*step/40,0,0,yaw);
    assert.ok(floorHeight(mesh)>=-1e-8,'Collapsed blade penetrates floor: '+key+' step '+step);
  }
}


// Reduced motion settles both articulated and painted corpses immediately.
// Exercise the actual render dispatch, including its ground-shadow dimensions.
function corpseFrame(view,quiet,soft,elapsed){
  const start=view.indexOf('for(const m of g.corpses||[])');
  const end=view.indexOf('for(const m of g.mobs)',start);
  assert.ok(start>=0&&end>start);
  let angle,footprint;
  const g={time:1+elapsed,corpses:[{x:0,y:0,size:1.8,fallenAt:1}]};
  const render=new Function('g','quiet','visible','source','shadow','animal','miniature','rigged','fighter','pose',view.slice(start,end));
  render(g,quiet,()=>true,{floorAt:()=>0},(m,z,w,h)=>{footprint=[w,h];},
    ()=>false,()=>false,()=>!soft,(m,z,fall)=>{angle=fall;},
    (m,z,lean,stretch,width,shift,tone,fall)=>{angle=fall;});
  return {angle,footprint};
}
for(const soft of [false,true]){
  const settled=corpseFrame(source,false,soft,1);
  assert.equal(settled.angle,Math.PI/2);
  assert.equal(corpseFrame(source,false,soft,0).angle,0);
  assert.ok(Math.abs(corpseFrame(source,false,soft,.36).angle-Math.PI/4)<1e-8);
  for(const elapsed of [0,.18,.36,.72,1]){
    assert.deepEqual(corpseFrame(source,true,soft,elapsed),settled,
      'Reduced motion corpse must immediately settle: '+(soft?'painted':'rigged'));
  }
}


// A hit may tint a rigged enemy in reduced motion, but must not displace its mesh.
function hitFrame(view,quiet,hit){
  const start=view.indexOf('const rigged='),end=view.indexOf('for(const m of g.corpses',start);
  const points=[],tones=[];
  const api=new Function('quad','p','style','renderer',view.slice(start,end)+';return fighter');
  const fighter=api((key,a,b,c,d,tone)=>{points.push(...a,...b,...c,...d);tones.push(...tone);}, {x:0,y:2},'Hybrid',{soft:false});
  fighter({x:0,y:0,art:'skeleton',key:'skeleton',size:1.8,yaw:0},0,0,0,0,hit,0,0,quiet);
  return {points,tones};
}
const neutral=hitFrame(source,false,0),normalHit=hitFrame(source,false,1),quietHit=hitFrame(source,true,1);
assert.notDeepEqual(normalHit.points,neutral.points,'Normal hit recoils');
assert.deepEqual(quietHit.points,neutral.points,'Reduced motion hit must not recoil');
assert.deepEqual(quietHit.tones,normalHit.tones,'Reduced motion retains hit tint');
assert.notDeepEqual(quietHit.tones,neutral.tones,'Hit tint remains distinct');
assert.match(source,/fighterGait\(m,quiet,m\.moveSide\?\?0\),quiet\)/);

// Software mode retains the same animated joints and sword with fewer faces.
for(const key of ['skeleton','fangedSkeleton']){
  const low=render(key,0,0,0,0,0,0,true),full=render(key);
  assert.equal(low.length*3,full.length*2,'Software mesh uses two thirds of the faces');
  assert.ok(span(low,2)>span(full,2)*.95,'Keep standing height');
  for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
    const idle=render(key,0,0,0,yaw,0,0,true);
    assert.notDeepEqual(render(key,0,1,0,yaw,0,0,true),idle,'Windup');
    assert.notDeepEqual(render(key,0,0,1,yaw,0,0,true),idle,'Contact');
    assert.notDeepEqual(render(key,0,0,.4,yaw,0,0,true),idle,'Recovery');
    assert.notDeepEqual(render(key,0,0,0,yaw,.075,0,true),idle,'Stride');
    for(let i=0;i<=40;i++)assert.ok(floorHeight(render(key,Math.PI/2*i/40,0,0,yaw,0,0,true))>=-1e-8,'Software fall stays above ground');
  }
}

// Procedural humanoids must not march in place. Run the actual living-mob
// dispatch and mesh generator, rather than merely checking the helper.
function fighterFrame(view,m,time,quiet=false){
  const a=view.indexOf('const rigged='),b=view.indexOf('for(const m of g.corpses',a);
  const c=view.indexOf('for(const m of g.mobs)',b),d=view.indexOf('if(m.wind&&!m.casting)card',c);
  assert.ok(a>=0&&b>a&&c>b&&d>c);
  const render=new Function('g','t','quiet','p','source','visible','clamp','shadow','animal','miniature','swingArc','style','renderer','quad',
    view.slice(a,b)+view.slice(c,d)+'}');
  const points=[];
  render({mobs:[m]},time,quiet,{x:0,y:2},{floorAt:()=>0},()=>true,
    (x,a,b)=>Math.min(b,Math.max(a,x)),()=>{},()=>false,()=>false,()=>{},
    'Prototype',{soft:false},(key,a,b,c,d)=>points.push(...a,...b,...c,...d));
  assert.ok(points.length&&points.every(Number.isFinite));
  return points;
}
for(const art of ['ogre','guard','sergeant','warlord','chieftain','kobold']){
  for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
    const m={x:0,y:0,size:2.1,art,key:art,yaw,phase:.3,mode:'chase',walking:false,
      travelled:Math.PI/12.4,moveForward:1,moveSide:0};
    const idle=fighterFrame(source,m,0);
    assert.deepEqual(fighterFrame(source,m,1),idle,art+' stationary geometry');
    const moving={...m,walking:true};
    assert.notDeepEqual(fighterFrame(source,moving,0),idle,art+' stride');
    assert.deepEqual(fighterFrame(source,moving,1),fighterFrame(source,moving,0),art+' distance-driven pose');
    assert.deepEqual(fighterFrame(source,moving,0,true),idle,art+' reduced motion');
    for(const side of [-1,1]){
      const lateral={...moving,moveForward:0,moveSide:side};
      assert.notDeepEqual(fighterFrame(source,lateral,0),idle,art+' strafe '+side);
    }
  }
}


// Prototype humanoids must not clip their forearms or weapons through
// the floor during collapse. Sample the actual generated mesh at four headings.
for(const art of ['ogre','guard','sergeant','warlord','chieftain','kobold']){
  for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
    for(const size of [1.2,2.1,3.2]){
      for(let step=0;step<=40;step++){
        let minZ=Infinity;
        const fighter=new Function('quad','p','style','renderer',code+';return fighter')(
          (key,a,b,c,d)=>{minZ=Math.min(minZ,a[2],b[2],c[2],d[2]);},
          {x:0,y:2},'Prototype',{soft:false});
        fighter({x:0,y:0,art,key:art,size,yaw},0,Math.PI/2*step/40);
        assert.ok(minZ>=-1e-8,art+' floor penetration at fall step '+step);
      }
    }
  }
}


// Exercise the actual corpse dispatch on a raised tile. The shadow bias
// must not lift the mesh, and the head must join the torso in every frame.
{
  const start=source.indexOf('const rigged='),end=source.indexOf('for(const m of g.mobs)',start);
  const draw=new Function('g','quiet','visible','source','shadow','animal','miniature','style','renderer','quad','p',source.slice(start,end));
  const floor=1.35;
  for(const art of ['ogre','guard','sergeant','warlord','chieftain','kobold']){
    for(const size of [1.2,3.2]){
      const m={x:0,y:0,size,art,key:art,yaw:.72,fallenAt:0};
      for(let step=0;step<=80;step++){
        let low=Infinity,shadowZ,neck=false;
        draw({time:.72*step/80,corpses:[m]},false,()=>true,{floorAt:()=>floor},
          (_,z)=>{shadowZ=z;},()=>false,()=>false,'Prototype',{soft:false},
          (key,a,b,c,d)=>{
            low=Math.min(low,a[2],b[2],c[2],d[2]);
            if(step===0&&key==='plain'&&[a,b,c,d].some(v=>Math.abs((v[2]-floor)/(.88*size)-.77)<.04))neck=true;
          },{x:0,y:2});
        assert.equal(shadowZ,floor+.045);
        assert.ok(low>=floor-1e-8&&low<=floor+.001*size,art+' corpse floor contact '+step+' gap '+(low-floor));
        if(step===0)assert.ok(neck,art+' neck connects torso and head');
      }
    }
  }
}

// A body rotating as a single rigid piece would keep these joint positions
// constant in its own frame. Sample actual cap centers, removing the fall.
{
  const fighterPose=new Function('quad','p','style','renderer',code+';return fighter');
  function joints(angle){
    const caps=[];
    const fighter=fighterPose((key,a,b,c,d)=>{
      if(a===d&&caps.at(-1)!==a)caps.push(a);
    },{x:0,y:2},'Prototype',{soft:false});
    fighter({x:0,y:0,size:1/.88,art:'guard',yaw:0,fallenAt:0},0,angle);
    // Each of the 16 parts emits alternating end caps for all eight sides.
    const end=i=>caps[16*i+1];
    const knee=end(4),ankle=end(5),elbow=end(12);
    const kneeBend=(ankle[1]-knee[1])*Math.cos(angle)+(ankle[2]-knee[2])*Math.sin(angle);
    return {kneeBend,reach:elbow[0]};
  }
  const start=joints(0),early=joints(.45),late=joints(1.13),settled=joints(Math.PI/2);
  assert.ok(early.kneeBend>start.kneeBend+.075,'Knees buckle first');
  assert.ok(late.kneeBend<early.kneeBend-.065,'Knees release before impact');
  assert.ok(late.reach>early.reach+.06,'Arm follows after knees buckle');
  assert.ok(settled.reach>start.reach+.075,'Arm rests away from the torso');
}

// Ten humanoid families get a lower-detail volumetric mesh in
// Prototype software mode. Hybrid and Painted keep their existing art.
{
  const load=new Function('quad','p','style','renderer',code+';return {fighter,rigged}');
  const arts=['ogre','guard','sergeant','warlord','chieftain','kobold','goblinKing','goblin','orc','duergar'];
  for(const art of arts){
    for(const style of ['Prototype','Hybrid','Painted']){
      const {rigged}=load(()=>{},{},style,{soft:true});
      assert.equal(rigged({art}),style==='Prototype',art+' software style selection');
    }
    function sample(m,soft,fall=0,wind=0,impact=0,gait=0,lateral=0){
      let faces=0,min=Infinity,max=-Infinity;
      const points=[];
      const {fighter}=load((key,a,b,c,d)=>{
        faces++;for(const p of [a,b,c,d]){
          min=Math.min(min,p[2]);max=Math.max(max,p[2]);points.push(...p);
        }
      },{x:0,y:2},'Prototype',{soft});
      fighter(m,0,fall,wind,impact,0,gait,lateral);
      assert.ok(points.every(Number.isFinite));
      return {faces,min,max,points};
    }
    for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
      const m={art,key:art,x:0,y:0,size:2.1,yaw};
      const high=sample(m,false),low=sample(m,true);
      assert.equal(low.faces*4,high.faces*3,'Software uses three quarters of faces');
      if(['goblin','orc','duergar'].includes(art)){
        assert.equal(high.faces,640,'Humanoid full-detail budget');
        assert.equal(low.faces,480,'Humanoid software budget');
      }
      if(art==='goblinKing'){
        assert.equal(high.faces,660,'King full-detail face budget');
        assert.equal(low.faces,495,'King software face budget');
        for(let i=0;i<=40;i++){
          const fall=sample({...m,fallenAt:0},false,Math.PI/2*i/40);
          assert.ok(fall.min>=-1e-8&&fall.min<=.006*m.size,'King full-detail floor contact');
        }
      }
      assert.ok(Math.abs(high.max-low.max)<.03*m.size,'Keep standing silhouette height');
      for(const args of [[0,1],[0,0,1],[0,0,0,.075],[0,0,0,0,.075]]){
        assert.notDeepEqual(sample(m,true,...args).points,low.points,'Retain attack and gait articulation');
      }
      for(const size of [1.2,3.2])for(let i=0;i<=40;i++){
        const fall=sample({...m,size,fallenAt:0},true,Math.PI/2*i/40);
        assert.ok(fall.min>=-1e-8&&fall.min<=.006*size,'Low-detail corpse floor contact '+art+' '+i);
      }
    }
  }
}

// The original goblin king painting wears a crown. Keep the boss's
// identifying silhouette in Prototype rather than an ordinary helmet.
{
  const load=new Function('quad','p','style','renderer',code+';return fighter');
  for(const soft of [false,true])for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
    const capture=(art,wind=0,strike=0)=>{
      const points=[];
      const fighter=load((key,...vertices)=>{
        if(key==='gold')for(const v of vertices.slice(0,4))if(v[2]>1.045*.88)points.push(v);
      },{x:0,y:2},'Prototype',{soft});
      fighter({art,key:art,x:0,y:0,size:1,yaw},0,0,wind,strike);
      return points;
    };
    assert.equal(capture('guard').length,0,'Ordinary guard has no crown');
    const crown=capture('goblinKing');
    assert.ok(crown.length>0,'King crown is present at every heading');
    assert.ok(Math.max(...crown.map(v=>v[2]))>=1.12*.88,'Crown extends above helmet');
    assert.ok(capture('goblinKing',1).length>0&&capture('goblinKing',0,1).length>0,'Crown persists through attack');
  }
}

 // Distinct face geometry is attached to the king's local forward axis.
 {
   const load=new Function('quad','p','style','renderer',code+';return fighter');
   for(const soft of [false,true])for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
     for(const [wind,strike] of [[0,0],[1,0],[0,1]]){
       const capture=art=>{
         const faces=[];
         const fighter=load((key,a,b,c,d,tone)=>{
           if(key==='plain'&&tone[0]===.075&&tone[1]===.045&&tone[2]===.035)faces.push([a,b,c,d]);
         },{x:0,y:2},'Prototype',{soft});
         fighter({art,key:art,x:0,y:0,size:1,yaw},0,0,wind,strike);
         return faces;
       };
       assert.equal(capture('guard').length,0,'Only the king has these facial markings');
       const faces=capture('goblinKing');
       assert.equal(faces.length,3,'Two eyes and mouth remain visible in both detail modes');
       for(const face of faces)for(const [x,y,z] of face){
         const forward=(x*Math.sin(yaw)-y*Math.cos(yaw))/.88;
         assert.ok(forward-(-.10*wind+.14*strike)>=.101-1e-8,'Face stays on head front');
         assert.ok(z>=.828*.88-1e-8&&z<=.908*.88+1e-8,'Face follows head height');
       }
     }
   }
 }

// Direction changes at a fixed travelled phase may steer the stride,
// but cannot swap the supporting foot. Verify actual knee and ankle caps.
for(const key of ['skeleton','fangedSkeleton'])for(const soft of [false,true]){
  for(const phase of [1,-1])for(const [f,l] of [[1,0],[-1,0],[0,1],[0,-1],[.72,-.69],[.69,-.72],[-.72,.69],[-.69,.72]]){
    const forward=phase*.075*f,lateral=phase*.075*l;
    const travelled=(phase===1?1:3)*Math.PI/12.4;
    const mesh=render(key,0,0,0,0,forward,lateral,soft,travelled);
    for(const side of [-1,1]){
      const step=side*forward,sideStep=side*lateral;
      const lift=side===phase?.56*Math.min(.075,Math.hypot(forward,lateral)):0;
      assert.ok(hasJoint(mesh,side*.09+sideStep*.32,.035+step*.5,.245+lift*.5),'Steering knee '+key+' '+phase+' '+f+' '+l+' '+side);
      assert.ok(hasJoint(mesh,side*.105+sideStep*.65,step,.042+lift),'Steering ankle '+key+' '+phase+' '+f+' '+l+' '+side);
    }
  }
}


// Keep the lower jaw moving through the sword contact and recovery,
// including on the fanged variant and low-detail renderer. Inspect the
// actual chin vertex in world space instead of duplicating a pose-only helper.
for(const key of ['skeleton','fangedSkeleton'])for(const soft of [false,true]){
  for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2])for(const [wind,strike] of [[0,0],[1,0],[.3,.7],[0,1],[0,.4]]){
    const points=render(key,0,wind,strike,yaw,0,0,soft);
    const H=1.8*.88,x=.038,d=-.10*wind+.14*strike+.089;
    const h=.844-.026*wind-.038*strike-.009;
    const expected=[H*(Math.cos(yaw)*x+Math.sin(yaw)*d),H*(Math.sin(yaw)*x-Math.cos(yaw)*d),H*h];
    let found=false;
    for(let i=0;i<points.length;i+=3)if(expected.every((v,k)=>Math.abs(points[i+k]-v)<1e-8))found=true;
    assert.ok(found,'Jaw follows contact and recovery: '+key+' '+wind+' '+strike+' '+yaw+' '+soft);
  }
}

// Prototype humanoids must also preserve their supporting foot through
// direction changes. Inspect actual ankle-cap vertices, not a pose helper.
{
  const load=new Function('quad','p','style','renderer',code+';return fighter');
  for(const art of ['ogre','guard','sergeant','warlord','chieftain','kobold','goblinKing','goblin','orc','duergar','giant'])
    for(const soft of [false,true])for(const phase of [1,-1])
      for(const [f,l] of [[1,0],[-1,0],[0,1],[0,-1],[.72,-.69],[.69,-.72],[-.72,.69],[-.69,.72]]){
        const gait=phase*.075*f,lateral=phase*.075*l,points=[];
        const fighter=load((key,a,b,c,d)=>points.push(a,b,c,d),{x:0,y:8},'Prototype',{soft});
        fighter({art,key:art,x:0,y:0,size:1,yaw:0,moveForward:f,moveSide:l},0,0,0,0,0,gait,lateral);
        for(const side of [-1,1]){
          const step=side*gait*.95,sideStep=side*lateral;
          const lift=side===phase?.35*.95*Math.min(.075,Math.hypot(gait,lateral)):0;
          const expected=[.88*(side*(art==='giant'?.15:.12)+sideStep*.65),.88*step*.7,.88*(.06+lift)];
          assert.ok(points.some(p=>p.every((v,i)=>Math.abs(v-expected[i])<1e-8)),
            'Prototype support foot '+art+' '+soft+' '+phase+' '+f+' '+l+' '+side);
        }
      }
}
