'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {pose,draw,point,timing}=require('./Maul');

// Capture all filled outlines, including transparent decoration.
function outlines(rig){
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
    fill(){fills.push({path,paint:this.fillStyle});},
    createLinearGradient(){return {stops:[],addColorStop(_,color){this.stops.push(color);}};},
    clearRect(){},fillRect(){},closePath(){},stroke(){},clip(){}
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

for(const quiet of [false,true]){
  test('Only a strike paints the weapon, quiet='+quiet,()=>{
    for(const state of [{},{rite:1},{blocking:1},{blocking:.3},{digging:timing.dig},
      {casting:true,remaining:.3},{remaining:timing.duration},{remaining:0}]){
      const rig=pose({...state,quiet});
      const clears=[];
      draw({width:640,height:480,getContext:()=>({clearRect(...args){clears.push(args);}})},rig);
      assert.deepEqual(clears,[[0,0,640,480]],rig.phase);
    }
  });
  for(const mining of [false,true])test('Exposed shaft reaches bottom during '+(mining?'mining':'combat')+', quiet='+quiet,()=>{
    const duration=mining?timing.dig:timing.duration;
    for(let ms=5;ms<duration*1000;ms+=5){
      const remaining=duration-ms/1000;
      const rig=pose(mining?{digging:remaining,quiet}:{remaining,quiet});
      const outlinesWithPaint=outlines(rig);
      // Every hand polygon must belong to one of the two exact grip groups.
      // Keep all other shapes under the existing shaft/stray-outline gate.
      const gripPaints=['#483832','#647078','#8b6b54',...Array.from({length:4},()=>['#9c8064','#c1a78a']).flat(),'#b29574'];
      const hands=outlinesWithPaint.slice(-24);
      assert.deepEqual(hands.map(o=>o.paint),[...gripPaints,...gripPaints]);
      const c=Math.cos(rig.angle),s=Math.sin(rig.angle);
      for(const [index,anchor,side] of [[0,-215,-1],[12,-100,1]]){
        for(const {path} of hands.slice(index,index+12))for(const [x,y] of path){
          const dx=x-rig.x,dy=y-rig.y-rig.drop;
          const along=-s*dx+c*dy-anchor,across=side*(c*dx+s*dy);
          assert(Math.abs(along)<=40.01&&across>=-18.01&&across<=88.01,'Hand outline detached from grip');
        }
      }
      const fills=outlinesWithPaint.slice(0,-24).map(o=>o.path);
      const shaft=fills.find(path=>inside(path,rig.head.x,rig.head.y+rig.drop)&&
        inside(path,rig.x,rig.y+rig.drop));
      assert(shaft,rig.phase);
      if(rig.head.y+rig.drop<960){
        const bottom=point(rig,0,(960-rig.y-rig.drop)/Math.cos(rig.angle));
        assert(inside(shaft,bottom.x,960),'Floating shaft '+ms);
      }
      // Allow 10px for clipped texture paths beyond the head.
      // Below that, only the narrow haft and its bands remain.
      for(const path of fills)for(const [x,y] of path){
        const dx=x-rig.x,dy=y-rig.y-rig.drop;
        if(-s*dx+c*dy>-345)assert(Math.abs(c*dx+s*dy)<=16.01,'Unexpected outline beside shaft');
      }
    }
  });
}

test('Reduced motion fades the fully assembled weapon once',()=>{
  for(const quiet of [false,true])for(const state of [
    {remaining:.52},{remaining:.37},{remaining:.12},{digging:.40},
    {remaining:.53,interruptedDig:.31},{}]){
    const rig=pose({...state,quiet}),events=[],stack=[];
    const ctx={globalAlpha:1,globalCompositeOperation:'source-over',
      save(){stack.push([this.globalAlpha,this.globalCompositeOperation]);},
      restore(){[this.globalAlpha,this.globalCompositeOperation]=stack.pop();},
      clearRect(){},scale(){},translate(){},rotate(){},beginPath(){},
      moveTo(){},lineTo(){},closePath(){},clip(){},
      fill(){events.push(['paint',this.globalAlpha]);},
      stroke(){events.push(['paint',this.globalAlpha]);},
      createLinearGradient(){return {addColorStop(){}};},
      fillRect(...rect){events.push(['mask',this.globalAlpha,this.globalCompositeOperation,...rect]);}
    };
    draw({width:640,height:480,getContext:()=>ctx},rig);
    if(!rig.opacity){assert.equal(events.length,0);continue;}
    const paint=events.filter(e=>e[0]==='paint');
    assert(paint.length>0);
    assert(paint.every(e=>e[1]===1),'Paint components at full opacity');
    const masks=events.filter(e=>e[0]==='mask');
    assert.deepEqual(masks,rig.opacity<1?[['mask',rig.opacity,'destination-in',0,0,640,480]]:[]);
    if(masks.length)assert.deepEqual(events.at(-1),masks[0]);
    assert.equal(ctx.globalAlpha,1);assert.equal(ctx.globalCompositeOperation,'source-over');
  }
});
