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
    assert(Math.abs(cross)<1e-7,'Shaft anchors diverged');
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

// A strike enters from below the canvas, fully raised from release
// through follow-through. Reduced motion keeps the shaft in place.
for(const quiet of [false,true]){
  let previous=0;
  for(let ms=0;ms<=570;ms++){
    const rig=pose({remaining:timing.duration-ms/1000,quiet});
    const lift=quiet?rig.opacity:1-rig.drop/780;
    if(ms===0||ms===570)assert.equal(rig.opacity,0);
    else assert(rig.opacity>0&&rig.opacity<=1);
    if(quiet)assert.equal(rig.drop,0);
    if(ms<=120)assert(lift>=previous);
    if(ms>=120&&ms<=280)assert.equal(lift,1);
    if(ms>=280)assert(lift<=previous);
    assert(Math.abs(lift-previous)<.013);
    previous=lift;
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
// Other portrait HUD rules can follow the weapon rule.
const portrait=css.match(/@media\s*\(orientation:\s*portrait\)\s*\{\s*#world #maul\.hand\s*\{[^}]*?width:\s*([\d.]+)%/);
assert.ok(portrait,'Missing portrait maul canvas width');
const width=Number(portrait[1]);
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

 // Record the actual canvas path transforms at both grips, not just pose
 // anchors. Both cuffs and four finger paths must be painted over the shaft.
{
  const {draw}=require('./Maul');
  function paintedGrips(rig){
    const stack=[],grips=[];let x=0,y=0,mirror=1,vertices=[];
    const context={
      save(){stack.push([x,y,mirror]);},
      restore(){[x,y,mirror]=stack.pop();},
      translate(dx,dy){x+=dx;y+=dy;},
      scale(sx){mirror*=sx;},
      rotate(){},clearRect(){},fillRect(){},beginPath(){vertices=[];},
      moveTo(px,py){vertices.push([px,py]);},
      lineTo(px,py){vertices.push([px,py]);},
      closePath(){},stroke(){},clip(){},
      createLinearGradient(){return {addColorStop(){}};},
      fill(){
        if(this.fillStyle==='#9c8064')grips.push({x,y,mirror,vertices:[...vertices]});
      }
    };
    draw({width:1280,height:960,getContext:()=>context},rig);
    return grips;
  }
  for(const quiet of [false,true])for(const elapsed of [.08,.12,.2,.25,.4]){
    const rig=pose({remaining:timing.duration-elapsed,quiet});
    const grips=paintedGrips(rig);
    assert.equal(grips.length,8,'Both hands need four near-side fingers');
    for(const [index,anchor,side] of [[0,-215,-1],[4,-100,1]]){
      for(const g of grips.slice(index,index+4)){
        assert.equal(g.y,rig.y+rig.drop+anchor);
        assert.equal(g.mirror,side);
        assert.ok(g.vertices.some(([x])=>x<=-14)&&g.vertices.some(([x])=>x>=14),'Finger must wrap across shaft');
      }
    }
  }
  assert.equal(paintedGrips(pose()).length,0,'Idle hidden overlay must stay hidden');
}
