'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const start=source.indexOf('const rigged=');
const code=source.slice(start,source.indexOf('for(const m of g.corpses',start));
const load=new Function('quad','p','style','renderer',code+';return {fighter,rigged}');
const actor={art:'giant',key:'firegiant',x:0,y:0,size:2.6,yaw:0,attack:'Slam'};
let samples=0;
for(const soft of [false,true]){
  for(const style of ['Prototype','Hybrid','Painted'])
    assert.equal(load(()=>{},{},style,{soft}).rigged(actor),style==='Prototype','Keep other render modes unchanged');
  function capture(m,fall=0,wind=0,strike=0,gait=0,lateral=0){
    const mesh=[],colors=new Set();
    const api=load((key,a,b,c,d,color)=>{mesh.push(a,b,c,d);colors.add(color.join(','));},{x:0,y:3},'Prototype',{soft});
    api.fighter(m,1.2,fall,wind,strike,0,gait,lateral);
    return {mesh,colors,faces:mesh.length/4};
  }
  const idle=capture(actor);
  assert(idle.colors.has('1.55,0.46,0.08'),'Distinct flame beard');
  assert(idle.colors.has('0.95,0.62,0.23'),'Gilded shoulder armor');
  assert(idle.faces<=(soft?700:950),'Bound procedural mesh cost');
  assert.notDeepEqual(capture(actor,0,.9).mesh,idle.mesh,'Windup changes geometry');
  assert.notDeepEqual(capture(actor,0,0,.9).mesh,idle.mesh,'Strike changes geometry');
  assert.notDeepEqual(capture(actor,0,0,0,.06,.04).mesh,idle.mesh,'Stride changes geometry');
  for(const yaw of [0,.9,Math.PI,4.7])for(const size of [1.8,2.6,3.4])for(let i=0;i<=64;i++){
    const {mesh}=capture({...actor,yaw,size,fallenAt:1},Math.PI/2*i/64);
    let low=Infinity;for(const p of mesh){assert(p.every(Number.isFinite));low=Math.min(low,p[2]);}
    assert(low>=1.2-1e-8&&low<=1.2+.006*size,'Grounded fire giant collapse '+i);
    samples++;
  }
}
console.log('Fire giant Prototype: '+samples+' grounded poses, motion, art cues and style isolation passed.');
