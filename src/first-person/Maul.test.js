'use strict';
const assert=require('node:assert/strict');
const {pose,timing}=require('./Maul');
for(const rite of [false,true])for(const quiet of [false,true])for(const blocking of [false,true])for(let i=0;i<=570;i++){
  const state={rite,remaining:i/1000,blocking,quiet,time:i/37,walk:.7,sway:.4};
  const p=pose(state),[a,b]=p.grips;
  assert.deepEqual(p,pose(state),'Pose depends on hidden render state');
  assert(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-115)<1e-9,'Grip spacing changed');
  for(const [grip,length] of [[a,215],[b,100],[p.head,390]]){
    assert(Math.abs(Math.hypot(grip.x-p.pommel.x,grip.y-p.pommel.y)-length)<1e-9);
    const cross=(grip.x-p.pommel.x)*(p.head.y-p.pommel.y)-(grip.y-p.pommel.y)*(p.head.x-p.pommel.x);
    assert(Math.abs(cross)<1e-7,'Hand detached from shaft');
  }
}
for(const elapsed of [.12,timing.contact,.28,timing.duration]){
  const a=pose({remaining:timing.duration-elapsed+1e-7});
  const b=pose({remaining:Math.max(0,timing.duration-elapsed-1e-7)});
  assert(Math.hypot(a.head.x-b.head.x,a.head.y-b.head.y)<.001,'Pose discontinuity');
}
assert.equal(pose({remaining:timing.duration}).phase,'windup');
assert.equal(pose({remaining:timing.duration-timing.contact}).phase,'contact');
assert.equal(pose({blocking:true}).phase,'guard');
assert.equal(pose({remaining:.74,casting:true}).phase,'idle');
assert.deepEqual(pose({quiet:true,time:0}),pose({quiet:true,time:400,walk:1,sway:1}));
console.log('Maul rigid grip constraints, phase continuity, deterministic sampling and reduced motion passed');

// The full fist silhouette must stay inside the camera-space canvas, even
// at the bottom of a swing. The 44px margin encloses its rotated outline.
for(const rite of [false,true])for(const quiet of [false,true])for(let i=0;i<=570;i+=2)for(const blocking of [0,.5,1]){
  for(const walk of [-1,1])for(const sway of [-1,1]){
    const p=pose({rite,remaining:i/1000,blocking,quiet,walk,sway,time:i/17});
    for(const {x,y} of p.grips){
      assert(x>=44&&x<=1236&&y>=44&&y<=676,'Grip clipped during '+p.phase);
    }
  }
}

// Each sleeve has to connect the wrist to the bottom of the camera while
// the hands keep their spacing through a swing, a guard and a dig.
const {forearm}=require('./Maul');
for(const rite of [false,true])for(const quiet of [false,true])for(let i=0;i<=100;i++){
  const t=i/100;
  for(const params of [{remaining:timing.duration*t},{blocking:t},{digging:timing.dig*t}]){
    const rig=pose({...params,quiet,rite});
    rig.grips.forEach((hand,index)=>{
      const {elbow,length,angle}=forearm(hand,index===0);
      assert(index===0?elbow.x<hand.x:elbow.x>hand.x);
      assert(elbow.y>hand.y&&elbow.y<960);
      assert(Math.abs(hand.x-length*Math.sin(angle)-elbow.x)<1e-8);
      assert(Math.abs(hand.y+length*Math.cos(angle)-elbow.y)<1e-8);
      assert(hand.y<645,'Fingers must clear the bottom edge');
    });
  }
}
const dig=pose({digging:timing.dig*.64});
assert.equal(dig.phase,'dig');
assert(dig.head.y>pose().head.y+100);
assert.deepEqual(pose({digging:timing.dig}).grips,pose().grips);
assert(Math.abs(pose({digging:.25,quiet:true}).head.y-pose().head.y)<5);

// The portrait canvas is anchored on the right, cropping its left margin.
// Sweep the head silhouette through release and follow-through, including sway.
const css=require('node:fs').readFileSync(__dirname+'/screen.css','utf8');
const portrait=css.slice(css.lastIndexOf('@media (orientation:portrait)'));
const width=Number(portrait.match(/#world #maul\.hand\s*\{[^}]*?width:\s*([\d.]+)%/)[1]);
const left=1280*(1-100/width);
const corners=[[-113,-420],[-81,-455],[109,-455],[127,-432],[127,-375],[-101,-356]];
for(const rite of [false,true])for(let i=0;i<=570;i++)for(const sway of [-1,1]){
  const p=pose({rite,remaining:i/1000,sway});
  for(const [x,y] of corners){
    const screenX=p.x+x*Math.cos(p.angle)-y*Math.sin(p.angle);
    assert(screenX>=left+2&&screenX<=1278,'Portrait cropped the maul during '+p.phase);
  }
}
for(const quiet of [false,true]){
  const rest=pose({rite:true,quiet});
  assert.ok(rest.head.x>1100,'Keep the hammer clear of the fires in portrait');
  const impact=pose({rite:true,quiet,remaining:timing.duration-timing.contact});
  assert.ok(impact.head.x<rest.head.x);
}
for(const quiet of [false,true]){
  let last=pose({quiet});
  for(let i=1;i<=100;i++){
    const next=pose({quiet,rite:i/100});
    assert.ok(Math.abs(next.angle-last.angle)<.01,'Smooth approach to the altar');
    last=next;
  }
}

// Depth moves the rigid weapon targets, not the camera-relative shoulders.
// Check the actual render solve, including the inverse mapping used by
// the hand and pommel art. No projected limb may fall back to 2D reach.
{
  const {swingProjection,swingArms}=require('./Maul');
  const xyz=(p,z)=>[(p.x-640)*z/900,(p.y-480)*z/900,z];
  const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  const close=(a,b)=>assert(Math.abs(a-b)<1e-8);
  let projected=0;
  for(const rite of [false,true])for(const quiet of [false,true])
    for(const blocking of [0,.5,1])for(const sway of [-1,0,1])
      for(let i=0;i<=114;i++){
        const rig=pose({rite,quiet,blocking,sway,walk:sway,remaining:timing.duration-i*.005});
        const p=swingProjection(rig),arms=swingArms(rig,p);
        if(p.scale<1)projected++;
        if(quiet||blocking===1)assert.equal(p.scale,1);
        arms.forEach(({target,arm,local},j)=>{
          const shoulder=xyz({x:j?1240:450,y:1080},1);
          const wrist=xyz(target,target.depth??1.3);
          assert(Number.isFinite(arm.elbow.z),'Depth solve fell back to projected limb');
          const elbow=xyz(arm.elbow,arm.elbow.z);
          close(distance(shoulder,elbow),.62);
          close(distance(elbow,wrist),.58);
          close(target.x,rig.grips[j].x*p.scale+p.x);
          close(target.y,rig.grips[j].y*p.scale+p.y);
          close(local.elbow.x*p.scale+p.x,arm.elbow.x);
          close(local.elbow.y*p.scale+p.y,arm.elbow.y);
          close(local.length*p.scale,arm.length);
          close(local.angle,arm.angle);
        });
        close(Math.hypot(arms[0].target.x-arms[1].target.x,arms[0].target.y-arms[1].target.y),115*p.scale);
      }
  assert(projected>1000,'Normal swings must still use depth');
}

// Coarse projected sleeve-face coverage at the measured inset's lower-right
// target. This catches a return to the wide idle elbow, not alpha pixels;
// the separate native release gauntlet remains the acceptance gate.
{
  const {swingArms,swingProjection,upperArmMesh,forearmMesh}=require('./Maul');
  function contains([x,y],polygon){
    let inside=false;
    for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
      const [ax,ay]=polygon[i],[bx,by]=polygon[j];
      if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
    }
    return inside;
  }
  for(const steering of [false,true]){
    let covered=0;
    for(let ms=0;ms<=570;ms+=30){
      const rig=pose({time:ms/1000,remaining:Math.max(0,.57-ms/1000),
        walk:steering?Math.sin(.012*ms):0,sway:steering?Math.cos(.012*ms):0});
      const arms=swingArms(rig,swingProjection(rig));
      const faces=arms.flatMap(({target,arm},i)=>[
        ...upperArmMesh(arm.elbow,i===0).faces,...forearmMesh(target,arm.elbow).faces
      ].map(face=>face.points));
      for(let x=248;x<=280;x+=4)for(let y=151;y<=183;y+=4){
        if((x-264)**2+(y-167)**2>256)continue;
        const p=[(x-40.75)*1280/398.5,(y+28.875)*960/298.875];
        if(faces.some(face=>contains(p,face)))covered++;
      }
    }
    assert(covered<=70,'Leading sleeve projected target obstruction: '+covered);
  }
}

// The recovery-only elbow pole must not snap or leak into quiet/contact/
// full guard. The independent full-silhouette gate remains unchanged.
{
  const {swingArms,swingProjection}=require('./Maul');
  for(const quiet of [false,true])for(const blocking of [0,.5,1])for(const steering of [false,true]){
    let prior;
    for(let ms=379;ms<=491;ms++){
      const rig=pose({quiet,blocking,remaining:timing.duration-ms/1000,time:ms/1000,
        walk:steering?Math.sin(.012*ms):0,sway:steering?Math.cos(.012*ms):0});
      const bias=rig.grips[0].recoveryBias||0;
      if(quiet||blocking===1||ms<380||ms>490)assert.equal(bias,0);
      if(ms===425&&!quiet&&blocking===0)assert(bias>.9);
      assert.equal(rig.grips[1].recoveryBias,undefined);
      const elbow=swingArms(rig,swingProjection(rig))[0].arm.elbow;
      assert(Number.isFinite(elbow.z)&&elbow.z>0);
      if(prior)assert(Math.hypot(elbow.x-prior.x,elbow.y-prior.y)<2,
        'Late recovery elbow discontinuity at '+ms+' ms');
      prior=elbow;
    }
  }
}
