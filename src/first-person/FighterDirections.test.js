'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('./View'),'utf8');
const table=source.match(/  const fighterDirections=[\s\S]*?\n  \}\)\]\)\);/)?.[0];
assert(table,'Shared ring directions are prepared outside the fighter loop');
const start=source.indexOf('    function fighter(');
const end=source.indexOf('\n    }',start)+6;
const fighter=source.slice(start,end);
const cached='const directions=fighterDirections[N];';
assert(fighter.includes(cached));
const uncached=fighter.replace(cached,`const directions=Array.from({length:N},(_,i)=>{
  const q=i*2*Math.PI/N;
  return [Math.cos(q),Math.sin(q)];
});`);
// Exercise the actual fighter generator with a recording quad sink. The
// uncached oracle performs the identical ring calculation for each draw.
function make(code,soft){
  let calls=0,quads=[];
  const math=Object.create(Math);
  math.cos=v=>{calls++;return Math.cos(v)};
  math.sin=v=>{calls++;return Math.sin(v)};
  const render=new Function('Math','renderer','p','quad',table+'\n'+code+'\nreturn fighter;')(
    math,{soft},{x:2,y:4},(...args)=>quads.push(args));
  return (...args)=>{calls=0;quads=[];const contact=render(...args);return {calls,quads,contact}};
}
let cases=0;
for(const soft of [false,true]){
  const expected=make(uncached,soft),actual=make(fighter,soft);
  for(const art of ['skeleton','ogre','guard','sergeant','warlord','chieftain','kobold','goblinKing','goblin','orc','duergar','giant']){
    for(const [fall,wind,strike,hit,gait,lateral] of [[0,0,0,0,0,0],[0,.7,0,0,.04,.03],[0,0,.75,.2,-.03,.02],[1.2,0,0,0,0,0]]){
      const actor={art,key:art,x:1,y:1,size:1.5,yaw:.4,fallDir:1.2,fallenAt:fall?1:null,moveForward:.8,moveSide:.6,casting:art==='goblinKing',wind};
      const args=[actor,.2,fall,wind,strike,hit,gait,lateral,false];
      const a=expected(...args),b=actual(...args);
      assert.deepEqual(b.quads,a.quads,art+' unchanged mesh');
      assert.deepEqual(b.contact,a.contact,art+' unchanged contact');
      const n=art==='skeleton'?(soft?4:6):(soft?6:8);
      assert.equal(a.calls-b.calls,2*n,art+' no redundant ring trigonometry');
      cases++;
    }
  }
}
console.log(cases+' procedural fighter mesh and contact comparisons passed');
