'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./Underworld'),'utf8');
function loadStep(source,kin){
  const helpers=source.slice(source.indexOf('  const clamp='),source.indexOf('\n  const offset='));
  const start=source.indexOf('    scoutStep(dt){');
  const end=source.indexOf('    // A guide is an echo',start);
  return new Function('kin',helpers+';return ({'+source.slice(start,end)+'}).scoutStep;')(kin);
}
function exercise(step){
  const p={x:0,y:0,yaw:0};
  const g={s:{scout:1},p,world:{clear:()=>true},allies:4,company:[],time:0,
    livingKin:()=>[1,2,3,4],leadStep(){this.scout=null;},
    station(){return undefined;},slide(a,dx,dy){a.x+=dx;a.y+=dy;}};
  step.call(g,0);
  const first=g.company.slice();
  g.station=(_yaw,x,y)=>({x,y});
  g.time=.3;step.call(g,.3);
  return {first,second:g.company,player:p};
}
const kin=[0,1,2,3,4].map(i=>({key:'brother'+i}));
const {first,second}=exercise(loadStep(source,kin));
assert.equal(first.length,4,'A blocked formation must not drop recruited brothers');
assert.deepEqual(first.map(a=>a.ally),[1,2,3,4]);
assert.equal(second.length,4);
assert(first.every((a,i)=>a===second[i]),'A rank retry should retain the same actors');
assert.equal(new Set(second.map(a=>a.slot.x+','+a.slot.y)).size,4,'Retry distinct formation slots');
