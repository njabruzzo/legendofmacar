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
