'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
require('./SkinRat');require('./SkinSpider');require('./SkinWolf');require('./Creatures');require('./Figures');
const source=fs.readFileSync(require.resolve('./View'),'utf8');
const start=source.indexOf('    function draw(o,stream){'),end=source.indexOf('\n    }',start)+6;
const resetStart=source.indexOf('return {reset(){',end)+'return {reset(){'.length;
const resetEnd=source.indexOf('},draw(cam,stat,dynamic)',resetStart);
assert(start>=0&&end>start&&resetEnd>resetStart);
function renderer(){
  const slots=new Map(),uploads=[],deleted=[],gpu=new Map(),dyn={dynamic:true};let bound,created=0;
  const gl={STATIC_DRAW:'static',DYNAMIC_DRAW:'dynamic',createBuffer:()=>({id:++created}),
    bindBuffer(_,id){bound=id;},bufferData(_,data,usage){gpu.set(bound,data.slice());uploads.push({id:bound,usage});},
    deleteBuffer(id){deleted.push(id);gpu.delete(id);},vertexAttribPointer(){},drawArrays(){}};
  const ctx={slots,dyn,gl,props:[0,1,2],bind(){}};vm.createContext(ctx);
  vm.runInContext(source.slice(start,end)+';globalThis.render=draw;globalThis.reset=()=>{'+source.slice(resetStart,resetEnd)+'};',ctx);
  return {uploads,deleted,draw(batch){ctx.render(batch,!batch.settled);assert(gpu.get(bound).every((value,i)=>value===batch.data[i]),'GPU must contain the current CPU mesh');},
    reset:ctx.reset,get created(){return created;}};
}
const cases=Object.keys(MacarCreatures.clips).map(key=>({name:key,actor:{key,x:1,y:2,size:1.1,fallenAt:0},
  draw:(m,z,t,yaw)=>[MacarCreatures.draw(m,z,t,false,yaw)]}));
for(const low of [false,true])cases.push({name:'pordoom '+low,actor:{art:'pordoom',x:1,y:2,size:1.8,fallenAt:0},
  draw:(m,z,t,yaw)=>MacarFigures.draw(m,z,t,false,yaw,low)});
for(const c of cases){
  const r=renderer(),m=c.actor;let z=0,yaw=0,time=5;
  const render=()=>{const batches=c.draw(m,z,time,yaw);batches.forEach(b=>r.draw(b));return batches;};
  const batches=render(),count=batches.length;
  assert(batches.every(b=>b.settled));assert.equal(r.uploads.length,count);
  render();assert.equal(r.uploads.length,count,'Unchanged settled mesh reuses GPU data');
  for(const change of [()=>m.x+=.75,()=>m.y-=.5,()=>z+=.4,()=>yaw+=.8,()=>m.size*=.8]){
    const uploads=r.uploads.length;change();render();assert.equal(r.uploads.length,uploads+count,c.name+' changed mesh uploads once');
    render();assert.equal(r.uploads.length,uploads+count);assert.equal(r.created,count,'Reuse the existing GPU buffers');
  }
  m.fallenAt=time;let uploads=r.uploads.length;
  assert(render().every(b=>!b.settled));render();assert.equal(r.uploads.length,uploads+2*count,'Moving meshes stream every draw');
  assert(r.uploads.slice(-count).every(u=>u.usage==='dynamic'));
  time+=5;uploads=r.uploads.length;render();assert.equal(r.uploads.length,uploads+count,'A new settled pose replaces the old GPU pose');
  render();assert.equal(r.uploads.length,uploads+count);
  r.reset();assert.equal(r.deleted.length,count);render();assert.equal(r.created,2*count,'Reset recreates static buffers');
}
// Unversioned dungeon geometry retains the existing static upload behavior.
{
  const r=renderer(),batch={key:'stone',settled:true,data:new Float32Array(24)};
  r.draw(batch);r.draw(batch);assert.equal(r.uploads.length,1);r.reset();assert.equal(r.deleted.length,1);
}
console.log('Actual WebGL draw uploads revised creature/figure corpses once, reuses settled buffers, streams motion and resets cleanly');
