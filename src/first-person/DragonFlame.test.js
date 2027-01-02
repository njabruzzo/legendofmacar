'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,dist}=require('./Underworld');
const view=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const pose=view.slice(view.indexOf('    let dragonJaw;'),view.indexOf('    function animal(m,z)'));
const mobs=view.indexOf('    for(const m of g.mobs)if(visible(m)){');
const recovery=view.indexOf('      const effectRecovery=attackEffectRecovery(m);',mobs);
assert(mobs>=0&&recovery>mobs,'Expected living pose before recovery effects');
const living=view.slice(mobs,recovery);
const effect=view.slice(view.indexOf('    const breath=g.dragonBreath'),view.indexOf('    // The spell marks a fixed position.'));
const draw=new Function('g','quiet','p','quad','card','dist',`
  const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw),t=quiet?0:1.2,source=g.world;
  const visible=()=>true,shadow=()=>{},swingArc=()=>{},animal=()=>false,miniature=()=>false,rigged=()=>false;
  const point=(p,z)=>[p.x,p.y,z],light=()=>{},ahead=()=>1,clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  ${pose}
  ${living}
  }
  ${effect}
`);

for(const yaw of [0,.83,Math.PI])for(const quiet of [false,true]){
  const sn=Math.sin(yaw),cs=Math.cos(yaw),p={x:0,y:0,yaw};
  const m={x:sn*2.2,y:-cs*2.2,size:3.4,art:'dragon',phase:3,mode:'chase'};
  const world={floorAt:()=>0,clear:()=>true};
  const g={world,inBreath:Expedition.prototype.inBreath,mobs:[m]};
  const cone={x:m.x,y:m.y,yaw:yaw+Math.PI,length:18,mouth:1,width:6,remaining:.21,duration:1.4};
  function render(){
    const edges=[],cards=[];
    let sprite;
    draw(g,quiet,p,(key,a,b,c,d)=>{
      if(key==='dragon')sprite=[a,b,c,d];
      if(key==='plain')edges.push([a,b,c,d]);
    },(key,at,z,h,w,tone,push)=>cards.push({key,at,z:z+h/2,push}),dist);
    const [a,b,,d]=sprite;
    assert(.5-.87*(d[2]-1.46)/(d[0]*sn-d[1]*cs)>.02,'Horns clear the frame');
    if(g.dragonBreath||m.casting){
      const fire=cards.find(c=>c.push>0);
      const jaw=a.map((n,i)=>n+(b[i]-n)*245/412+(d[i]-n)*(1-128/387));
      assert(Math.hypot(jaw[0]-fire.at.x,jaw[1]-fire.at.y,jaw[2]-fire.z)<1e-6,'Charge follows jaw');
    }
    return {edges,billows:cards.filter(c=>c.key==='wildfire')};
  }
  Object.assign(m,{casting:true,attack:'Cast',wind:.29});
  assert.equal(render().edges.length,0);
  Object.assign(m,{casting:false,attack:'Breath',wind:0});
  g.dragonBreath=cone;
  const warning=render();
  assert.equal(warning.billows.length,0);
  assert(warning.edges.length>0);
  // Outer vertices must coincide with the gameplay boundary at every angle.
  for(const [a,b] of warning.edges){
    for(const [x,y] of [a,b]){
      const u=(x-m.x)*cs+(y-m.y)*sn,v=(y-m.y)*cs-(x-m.x)*sn;
      const radius=(cone.mouth+(cone.width-cone.mouth)*v/cone.length)/2;
      assert(Math.abs(v-cone.length)<1e-6||Math.abs(Math.abs(u)-radius)<1e-6);
    }
  }
  g.dragonImpact={...cone,duration:.35};g.dragonBreath=null;
  const hit=render();
  assert(hit.billows.length>0);
  assert.deepEqual(hit.edges,warning.edges);
  world.clear=()=>false;
  assert.deepEqual(render(),{edges:[],billows:[]},'No flames through cover');
}
