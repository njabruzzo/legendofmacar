'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
function resolve(source){
  const start=source.indexOf('        let impact=contacts.get(m);');
  const end=source.indexOf('        const h=impact.z;',start);
  if(start<0||end<0)throw Error('Missing impact block');
  return new Function('modeled','style','m','root','contacts','p','Z','d','size','dx','dy','cs','sn','z','proceduralContact',
    'const bodyHeight=size*.53;'+source.slice(start,end)+';return impact;');
}
function fixture(source,modeled,muzzle=false,style='Hybrid'){
  const m={x:0,y:0,hits:1,...(muzzle?{muzzle:{x:40,y:60,z:5}}:{})};
  const cached={x:20,y:30,z:4},root={MacarFigures:{contact:()=>cached}},contacts=new WeakMap();
  const p={x:0,y:-2},args=[modeled,style,m,root,contacts,p,1.5,2,2,0,-2,1,0,0];
  const evaluate=resolve(source),first=evaluate(...args);
  const old=first;m.hits=2;args[0]=false;
  const next=evaluate(...args);
  return {first,next,old};
}
for(const muzzle of [true,false])for(const style of ['Hybrid','Prototype','Painted']){
  const {first}=fixture(source,false,muzzle,style);
  assert(Math.abs(first.x+.31)<1e-12&&Math.abs(first.y+.76)<1e-12,'Use current fallback, not stale contact');
}
for(const muzzle of [true,false]){
  const {first,next}=fixture(source,true,muzzle,'Prototype');
  assert(first.x>10,'Modeled attack retains its authored anchor');
  assert(Math.abs(next.x+.31)<1e-12&&Math.abs(next.y+.76)<1e-12,'New hit after switching mode uses fallback');
}

// Freeze the first blade contact through recoil. A later strike must
// sample the new blade position rather than the previous burst.
{
  const evaluate=resolve(source),m={x:0,y:0,hits:1};
  const args=[false,'Prototype',m,{},new WeakMap(),{x:0,y:-2},1.5,2,2,0,-2,1,0,0];
  const first=evaluate(...args,{x:1,y:0,z:1.5});
  assert.equal(first.x,.84);
  assert.equal(first.y,-.32);
  assert.equal(first.z,1.5);
  const recoil={x:-1,y:0,z:1.5};
  assert.strictEqual(evaluate(...args,recoil),first);
  m.hits++;
  assert.equal(evaluate(...args,recoil).x,-.84);
}
