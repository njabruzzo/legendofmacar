'use strict';
const assert=require('node:assert/strict');
const {draw,pose,timing}=require('./Maul');
function inspect(rig){
  const groups=[];let path=[];
  const ctx=new Proxy({beginPath(){path=[];},moveTo(...args){path.push(['move',...args]);},
    arc(...args){path.push(['arc',...args]);},
    fill(){if(this.fillStyle==='#54361b')groups.push(path.slice());},
    createLinearGradient(){return {addColorStop(){}};}},
    {get(target,key){return key in target?target[key]:()=>{};}});
  draw({width:1280,height:960,getContext:()=>ctx},rig);
  assert.equal(groups.length,4,'One rivet fill per band on each bracer');
  for(const group of groups){
    assert.equal(group.length,4);
    for(let i=0;i<group.length;i+=2){
      const [op,x,y,r,start,end]=group[i+1];
      assert.equal(op,'arc');assert.equal(r,2.5);
      assert.equal(start,0);assert.equal(end,2*Math.PI);
      assert.deepEqual(group[i],['move',x+r,y]);
    }
    assert(group[3][1]-group[1][1]>5,'Rivets do not overlap');
  }
  return groups.flat().filter(x=>x[0]==='arc');
}
for(const quiet of [false,true])for(let i=0;i<=24;i++){
  const t=i/24;
  for(const state of [{remaining:timing.duration*t},{blocking:t},{digging:timing.dig*t},
    {casting:true,remaining:timing.cast*t}]){
    assert.equal(inspect(pose({...state,quiet,time:t,walk:.8,sway:-.7})).length,8);
  }
}
console.log('200 maul poses, 1600 separated rivets');
