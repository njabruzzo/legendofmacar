'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {pose,draw,forearm,timing}=require('./Maul');

// Shaft shadows and decorative washes cannot substitute for solid leather.
// Recognize the hex, rgba and linear-gradient paints used by the maul.
function opaque(style){
  if(typeof style!=='string')return style.stops.length>0&&style.stops.every(opaque);
  if(/^#[0-9a-f]{6}$/i.test(style))return true;
  if(/^#[0-9a-f]{8}$/i.test(style))return style.slice(-2).toLowerCase()==='ff';
  if(style.startsWith('rgba('))return Number(style.slice(style.lastIndexOf(',')+1,-1))===1;
  throw Error('Unsupported maul paint '+style);
}

// Record filled outlines in camera coordinates, including the mirrored hand.
// Ignore strokes so a dark outline alone cannot bridge a gap in the glove.
function outlines(rig,includeWashes=false){
  const fills=[],stack=[];
  let transform=(x,y)=>[x,y],path;
  function append(local){
    const parent=transform;
    transform=(x,y)=>parent(...local(x,y));
  }
  function vertex([x,y]){
    assert.ok(Number.isFinite(x)&&Number.isFinite(y),rig.phase+' has a non-finite path vertex');
    path.push([x,y]);
  }
  const ctx={
    save(){stack.push(transform);},
    restore(){transform=stack.pop();},
    translate(dx,dy){append((x,y)=>[x+dx,y+dy]);},
    scale(a,b){append((x,y)=>[a*x,b*y]);},
    rotate(angle){
      const c=Math.cos(angle),s=Math.sin(angle);
      append((x,y)=>[x*c-y*s,x*s+y*c]);
    },
    beginPath(){path=[];},
    moveTo(x,y){vertex(transform(x,y));},
    lineTo(x,y){vertex(transform(x,y));},
    quadraticCurveTo(cx,cy,x,y){
      const [a,b]=path.at(-1),[u,v]=transform(cx,cy),[p,q]=transform(x,y);
      for(let i=1;i<=16;i++){
        const t=i/16,r=1-t;
        vertex([r*r*a+2*r*t*u+t*t*p,r*r*b+2*r*t*v+t*t*q]);
      }
    },
    arc(x,y,r,start,end){
      for(let i=0;i<=32;i++){
        const a=start+(end-start)*i/32;
        this.lineTo(x+r*Math.cos(a),y+r*Math.sin(a));
      }
    },
    fill(){if(includeWashes||opaque(this.fillStyle))fills.push(path);},
    createLinearGradient(){return {stops:[],addColorStop(_,color){this.stops.push(color);}};},
    clearRect(){},closePath(){},stroke(){},clip(){}
  };
  draw({width:1280,height:960,getContext:()=>ctx},rig);
  return fills;
}

function inside(path,x,y){
  let hit=false;
  for(let i=0,j=path.length-1;i<path.length;j=i++){
    const [a,b]=path[j],[c,d]=path[i];
    if((b>y)!==(d>y)&&x<a+(c-a)*(y-b)/(d-b))hit=!hit;
  }
  return hit;
}

for(const [phase,state,label=phase] of [
  ['idle',{}],['guard',{blocking:.5},'half guard'],['guard',{blocking:1}],
  ['contact',{remaining:timing.duration-timing.contact}],
  ['contact',{remaining:timing.duration-timing.contact-.05},'follow-through'],
  ['dig',{digging:timing.dig*.64}]
])test('Both gloves cover the shaft and join the wrist during '+label,()=>{
  const rig=pose(state),fills=outlines(rig);
  assert.equal(rig.phase,phase);
  // The shaft spans both grips. Exclude it from the wrist check so the
  // wood cannot mask a missing glove heel when the forearm lines up with it.
  const shaft=fills.findIndex(path=>rig.grips.every(h=>inside(path,h.x,h.y)));
  assert.ok(shaft>=0,'Shaft must run through both grips');
  const front=fills.slice(shaft+1),glove=fills.slice(0,shaft).concat(front);
  rig.grips.forEach((hand,i)=>{
    function check(layer,angle,across,along,part){
      const c=Math.cos(angle),s=Math.sin(angle);
      const x=hand.x+c*across-s*along,y=hand.y+s*across+c*along;
      assert.ok(layer.some(path=>inside(path,x,y)),
        (i?'Right':'Left')+' '+part+' gap at '+across+', '+along);
    }
    // Span both edges of the wooden handle, in front of the shaft.
    for(const x of [-13,0,13])for(let y=-16;y<=16;y++)
      check(front,rig.angle,x,y,'grip');
    const {angle}=forearm(hand,i===0);
    for(const x of [-12,0,12])for(let y=0;y<=50;y++)
      check(glove,angle,x,y,'wrist');
  });
});

test('Sleeve folds stay continuous as the forearm turns in guard',()=>{
  // A small change in extension used to drop an entire fold at this angle.
  const before=outlines(pose({blocking:.46866}),true);
  const after=outlines(pose({blocking:.46867}),true);
  assert.equal(before.length,after.length);
});
