'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const {guardianStudy}=require('./Figures');
const game=globalThis.MacarFigures;
const study=guardianStudy();
const base={art:'guardian',key:'rubyGuardian',x:0,y:0,size:2.7};
const floor=.27;

test('The Guardian study leaves game and gallery rosters untouched',()=>{
  assert.notEqual(game,study);
  assert.equal(require('./Chambers').art.rubyGuardian,base.art);
  for(const roster of [game.catalog,game.prototypeCatalog,study.catalog,study.prototypeCatalog])
    assert(!Object.hasOwn(roster,base.art));
  assert.equal(game.draw(base,0,0,false,0),null);
  assert.equal(study.draw(base,0,0,false,0)[0].key,base.art);
  assert.equal(game.draw(base,0,0,false,0),null);
  // The second tile in the middle row supplies the full 423 x 420 painting.
  const view=fs.readFileSync(require.resolve('./View'),'utf8');
  const atlas=view.match(/foes:\s*\['([^']+)',\[([\d,]+)\],\[([\d,]+)\]\]/);
  assert(atlas);
  assert.equal(atlas[1].split(' ')[4],base.art);
  const [x,y]=atlas.slice(2).map(s=>s.split(',').map(Number));
  assert.deepEqual([x[2]-x[1],y[2]-y[1]],[423,420]);
});

for(const low of [false,true])test('Guardian contact, support and collapse, low detail '+low,()=>{
  const mesh=study.sculpt(base.art,low);
  assert(mesh.indices.length<=game.sculpt('orc',low).indices.length);
  assert(mesh.indices.every(i=>i<mesh.bones.length));
  assert(mesh.bones.every(i=>i<mesh.pivots.length));
  for(let i=3;i<mesh.vertices.length;i+=6){
    assert(mesh.vertices[i]>=0&&mesh.vertices[i]<=1);
    assert(mesh.vertices[i+1]>=0&&mesh.vertices[i+1]<=1);
  }
  // The fist's central front vertex comes from the painted knuckle.
  const fist=mesh.indices.findIndex(i=>mesh.bones[i]===2&&
    Math.abs(mesh.vertices[i*6+3]*423-71)<.001&&Math.abs(mesh.vertices[i*6+4]*420-278)<.001);
  assert(fist>=0&&fist<mesh.split);
  for(const attack of ['Slam','Sweep'])for(let j=0;j<8;j++){
    const yaw=j*Math.PI/4,duration=attack==='Slam'?.91:.58;
    const frames=[{}, {walking:true,travelled:.21},{flash:.24},{stagger:.62},
      ...Array.from({length:11},(_,k)=>({wind:k===10?1e-10:duration*(1-k/10)})),
      {recovery:.46},{recovery:.24},{recovery:.1},
      ...Array.from({length:12},(_,k)=>({fallenAt:0,time:k*.08}))];
    let before;
    for(const frame of frames){
      const actor={...base,attack,duration,...frame};
      const parts=study.draw(actor,floor,frame.time??1,false,yaw,low);
      let bottom=Infinity,top=-Infinity;
      for(const {data} of parts){
        assert(data.every(Number.isFinite));
        for(let i=2;i<data.length;i+=8){
          bottom=Math.min(bottom,data[i]);
          top=Math.max(top,data[i]);
        }
      }
      assert(Math.abs(bottom-floor)<1e-6);
      if(frame.time>=.8)assert(top-bottom<1.5,'Collapsed body remains down');
      const front=parts[0].data,point=study.contact(actor);
      if(frame.wind===1e-10)before=front;
      if(frame.recovery===.46){
        assert(before.every((value,i)=>Math.abs(value-front[i])<1e-5),'Continuous release');
        const reach=point.x*Math.sin(yaw)-point.y*Math.cos(yaw);
        assert(reach>1.3&&reach<1.5);
      }
      if(frame.recovery){
        const i=8*fist;
        assert(Math.hypot(point.x-front[i],point.y-front[i+1],point.z-front[i+2])<1e-6);
      }else assert.equal(point,undefined);
    }
  }
});
