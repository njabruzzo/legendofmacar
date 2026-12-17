'use strict';
const assert=require('node:assert/strict');
require('./Figures');
const {draw,sculpt,pose}=globalThis.MacarFigures;
const actor={art:'elf',key:'drow',x:1,y:2,yaw:0,size:1.95,mode:'chase'};
assert(draw(actor,.3,0,false,0),'Drow warrior has a jointed figure');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const check=new Function('root','style','dist','p','g','quiet','renderer','figures',
  source.slice(source.indexOf('function miniature('),source.indexOf('for(const body of g.kinRemains'))+';return miniature;');
for(const style of ['Prototype','Hybrid','Painted'])for(const range of [2,9,18]){
  const figures=[];
  const render=check(globalThis,style,()=>range,{}, {time:0},false,{soft:false},figures);
  const enabled=style==='Prototype'&&range<17;
  assert.equal(render(actor,.3,.42),enabled,'Limit drow to close Prototype rendering');
  assert.equal(figures.length,enabled?2:0);
}
for(const low of [true,false]){
  const mesh=sculpt('elf',low);
  assert(mesh.indices.length<=sculpt('duergar',low).indices.length,'Bound mesh cost for a patrol pair');
  assert(mesh.indices.every(i=>i<mesh.bones.length)&&mesh.bones.every(i=>i<mesh.pivots.length));
  const sample=(state={},time=0,quiet=false,yaw=0)=>{
    const parts=draw({...actor,...state},.3,time,quiet,yaw,low);
    let floor=Infinity;
    for(const {data} of parts){
      assert(data.every(Number.isFinite),'Finite drow vertices');
      for(let i=2;i<data.length;i+=8)floor=Math.min(floor,data[i]);
    }
    assert(Math.abs(floor-.3)<1e-6,'Boot or fallen body stays grounded');
    return parts[0].data.slice();
  };
  const idle=sample(),cast={attack:'Cast',duration:.84,wind:.34};
  assert.notDeepEqual(idle,sample(cast),'Visible cast windup');
  assert.notDeepEqual(idle,sample({walking:true,travelled:.24,moveForward:-1}),'Retreat changes stride');
  assert.notDeepEqual(idle,sample({},0,false,1.1),'Body follows its heading');
  assert.deepEqual(sample(cast,0,true),sample({},0,true),'Reduced motion');
  const hand={...actor,...cast,casting:true};
  draw(hand,.3,0,false,0,low);
  const glow=globalThis.MacarFigures.contact(hand);
  assert(glow.x<actor.x&&glow.y<actor.y&&glow.z>1.3,'Windup glow reaches the raised free hand');
  draw(hand,.3,0,false,Math.PI,low);
  const opposite=globalThis.MacarFigures.contact(hand);
  assert(Math.abs(glow.x+opposite.x-2*actor.x)<1e-6&&Math.abs(glow.y+opposite.y-2*actor.y)<1e-6,
    'Spell glow rotates with the body');
  const ready=pose({...actor,...cast},0,false).joints;
  assert(ready[6][0]>ready[5][0],'Free hand leads the spell, sword stays low');
  const before=sample({...cast,wind:1e-7});
  const after=sample({...cast,wind:0,recovery:.46});
  assert(before.every((v,i)=>Math.abs(v-after[i])<1e-4),'Cast release is continuous');
  for(let i=0;i<=12;i++)sample({fallenAt:0},i/12,false,.57);
}
