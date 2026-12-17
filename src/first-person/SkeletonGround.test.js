'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const start=source.indexOf('    function fighter(');
const end=source.indexOf('    for(const m of g.corpses',start);
const load=new Function('Math','quad','p','renderer',source.slice(start,end)+';return fighter');
// The scene must use the real floor for procedural corpses; the painted
// sprite and shadow offsets are unrelated to the articulated support hull.
assert.match(source,/if\(rigged\(m\)\)fighter\(m,floor,fall\);/);
let poses=0;
for(const soft of [false,true])for(const key of ['skeleton','fangedSkeleton'])
for(const yaw of [0,Math.PI/2,Math.PI,-.7])for(const size of [.8,1.5,2.2])
for(const floor of [0,1.3,-.6])for(let i=0;i<=64;i++){
  let min=Infinity,faces=0;
  const fighter=load(Math,(_,a,b,c,d)=>{
    for(const p of [a,b,c,d])min=Math.min(min,p[2]);
    faces++;
  },{x:2,y:0},{soft});
  fighter({art:'skeleton',key,x:3,y:-2,size,yaw,fallenAt:0},floor,i/64*Math.PI/2);
  const gap=min-floor;
  assert.ok(faces>0&&gap>=-1e-7&&gap<.0001,
    'Ground contact: '+[soft,key,yaw,size,floor,i,gap].join(', '));
  poses++;
}
console.log(poses+' grounded skeleton collapse poses passed');
