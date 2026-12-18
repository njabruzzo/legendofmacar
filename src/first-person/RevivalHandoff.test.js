'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('./Underworld'),'utf8');
// Exercise the actual handoff method, with only world visibility and the
// party state controlled, so the test cannot pass on a copied algorithm.
const start=source.indexOf('    revivalStep(){');
const end=source.indexOf('    pressure(manual)',start);
assert(start>=0&&end>start);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const step=new Function('dist','return ({'+source.slice(start,end)+'}).revivalStep')(dist);
for(const art of ['pordoom','fendur','orbo','talpor']){
  for(const scout of [false,true])for(const condition of ['near','far','wall','blocked','combat','absent']){
    const actor={art,x:2,y:4,yaw:1,travelled:3,walking:true,pivoting:true,moveForward:1,moveSide:.5,next:12};
    const before={...actor},ready={art,x:0,y:0,yaw:-.65,risingAt:1,riseDuration:1.4,speech:{title:art}};
    const other={art:'other',x:9,y:8},otherBefore={...other};
    const g={p:{x:0,y:condition==='far'?8:2},s:{combat:condition==='combat'?{}:null},time:2.39,
      revivals:[ready],company:condition==='absent'?[other]:[other,actor],scout:scout?actor:null,fx:{},
      world:{free:()=>condition!=='blocked',clear:()=>condition!=='wall'}};
    step.call(g);
    assert.deepEqual(actor,before,'No movement before rise ends');
    assert.equal(g.revivals.length,1);
    g.time=2.5;step.call(g);
    assert.equal(g.revivals.length,0);
    assert.equal(g.fx.speech,ready.speech);
    assert.deepEqual(other,otherBefore);
    if(condition==='near'){
      assert.deepEqual([actor.x,actor.y,actor.yaw],[ready.x,ready.y,ready.yaw],art+' continuous rise');
      assert.deepEqual([actor.travelled,actor.walking,actor.pivoting,actor.moveForward,actor.moveSide],[0,false,false,0,0]);
      assert.equal(actor.next,scout?0:12);
    }else assert.deepEqual(actor,before,'Do not teleport '+condition);
  }
}
console.log('48 revival handoffs preserve the visible pose or existing safe formation.');
