'use strict';
const assert=require('node:assert/strict');
const {pose,timing,draw}=require('./Maul');
let cases=0;
for(const quiet of [false,true])for(const rite of [false,true])
for(let i=0;i<=30;i++){
  const t=i/30;
  for(const state of [{remaining:timing.duration*t},{blocking:t},
    {digging:timing.dig*t},{casting:true,remaining:timing.cast*t}]){
    const bands=[];let path=[],depth=0,skinStarted=false;
    const ctx=new Proxy({
      createLinearGradient(...args){return {args,stops:[],addColorStop(...s){this.stops.push(s);}};},
      beginPath(){path=[];},moveTo(x,y){path.push([x,y]);},
      lineTo(x,y){path.push([x,y]);},
      quadraticCurveTo(){skinStarted=true;},
      save(){depth++;},restore(){depth--;},
      fill(){const g=this.fillStyle;
        if(g?.stops?.[0]?.[1]==='#17100cb0'){
          assert(!skinStarted,'Contact shadow must be underneath the fingers');
          bands.push({g,points:path.slice()});
        }
      }
    },{get(target,key){return key in target?target[key]:(()=>{});}});
    draw({width:560,height:420,getContext:()=>ctx},pose({...state,quiet,rite,time:t}));
    assert.equal(depth,0);
    assert.equal(bands.length,4,'Each grip has two soft shaft contact edges');
    bands.forEach(({g,points},index)=>{
      const grip=index<2?-215:-100,side=index%2?1:-1;
      const inner=grip+side*24,outer=grip+side*42;
      assert.deepEqual(g.args,[0,inner,0,outer]);
      assert.deepEqual(g.stops,[[0,'#17100cb0'],[1,'#17100c00']]);
      assert.equal(points.length,4);
      for(const [x,y] of points){
        assert(y===inner||y===outer);
        assert(Math.abs(Math.abs(x)-(12-2*(10-y)/409))<1e-9,
          'Shadow stays on tapered wood, never across the background');
      }
    });
    cases++;
  }
}
console.log(cases+' grip contact shadow poses passed');
