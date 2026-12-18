'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,dist}=require('./Underworld');
const view=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const field=view.slice(view.indexOf('  function gazeField('),view.indexOf('  function render(g,'));
const pose=view.slice(view.indexOf('    function pose(m,z,'),view.indexOf('    function animal(m,z)'));
const draw=new Function('g','m','p','quad','card','dist',`
  const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw),t=1.2;
  const light=()=>{},point=(p,z)=>[p.x,p.y,z],clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  ${field}
  ${pose}
  const gem=pose(m,.018,.18,1.05,1.11,{x:0,y:0},1);
  gazeField(g,g.eyeGaze,quad,card,t);
  return gem;
`);

for(const yaw of [0,.87,Math.PI]){
  const p={x:0,y:0,yaw},sn=Math.sin(yaw),cs=Math.cos(yaw);
  const m={x:2.2*sn,y:-2.2*cs,art:'eye',size:3.4};
  const cone={x:m.x,y:m.y,yaw:yaw+Math.PI,open:true,length:14,angle:Math.PI/2};
  const g={world:{floorAt:()=>0,clear:()=>true},eyeGaze:cone,inGaze:Expedition.prototype.inGaze};
  function render(){
    g.suppressed=g.inGaze(p,cone);
    const mesh={};
    const gem=draw(g,m,p,(key,a,b,c,d)=>(mesh[key]??=[]).push([a,b,c,d]),()=>{},dist);
    const [[a,b,,d]]=mesh.eye;
    assert(.5-.87*(d[2]-1.46)/(d[0]*sn-d[1]*cs)>.02,'Crown stays in frame');
    const pin=(x,y)=>a.map((n,i)=>n+(b[i]-n)*x/423+(d[i]-n)*(1-y/401));
    assert.equal(!!gem,!!m.casting);
    if(gem)assert(Math.hypot(...pin(225,103).map((v,i)=>v-[gem.x,gem.y,gem.z][i]))<1e-6);
    if(mesh.shutter){
      const [x,y,z]=mesh.shutter[0][0],q=pin(144,238);
      assert(Math.hypot(x+sn*.011-q[0],y-cs*.011-q[1],z-q[2])<1e-6,'Shutter fits socket and clears portrait');
    }
    return mesh;
  }
  const field=render();
  assert(!field.shutter&&field.plain.length>0);
  // Unobstructed floor markings follow both radial edges and the outer arc.
  const onArc=([x,y])=>Math.abs(Math.hypot(x-m.x,y-m.y)-cone.length)<1e-6;
  function onRay([x,y]){
    const dx=x-m.x,dy=y-m.y,r=Math.hypot(dx,dy);
    return r<1e-6||Math.abs((dy*cs-dx*sn)/r-Math.cos(cone.angle/2))<1e-6;
  }
  assert(field.plain.some(face=>face.filter(onArc).length===2));
  for(const face of field.plain)assert(face.filter(onArc).length===2||face.filter(onRay).length>=2);
  g.world.clear=()=>false;
  assert(!render().plain,'No markings beyond cover');
  g.world.clear=()=>true;
  cone.open=false;
  m.casting=true;m.wind=.36;
  const blink=render();
  assert(blink.shutter&&!blink.plain&&!blink.shaft&&!blink.sheen,'Closed eye clears every boundary');
}
