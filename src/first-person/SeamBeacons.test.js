'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
global.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
require('./Figures');
const game=new MacarWorld.Expedition(require('../campaign/maps/campaign-levels.json'),null,()=>.7);
const view=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
function section(first,last){
  const i=view.indexOf(first),j=view.indexOf(last,i);
  assert(i>=0&&j>i);
  return view.slice(i,j);
}
const draw=new Function('source','p','items','quiet','t','quad',`
  const {clamp,dist}=MacarWorld,sn=Math.sin(p.yaw),cs=Math.cos(p.yaw);
  ${section('    const card=billboard.bind(null,quad);','    function shadow(')}
  ${section('function fallenLight(','function soul(')}
  for(const a of items){
    ${section('      if(a.dormant){','      const k=a.h;')}
  }
`);
function markers(a,p,quiet=false,time=0){
  const cards=[];
  draw(game.world,p,[a],quiet,time,(key,b,c,d,e,tone)=>{
    assert.equal(key,'aura');
    cards.push({centre:b.map((v,i)=>(v+d[i])/2),tone});
  });
  assert.equal(cards.length,2);
  return cards;
}
const eye=[game.p.x,game.p.y,game.eyeZ];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
// Segment/triangle test against the actual rubble and settled dwarf meshes.
function blocked({data},target){
  const ray=sub(target,eye);
  for(let i=0;i<data.length;i+=24){
    const point=k=>[data[k],data[k+1],data[k+2]];
    const a=point(i),b=sub(point(i+8),a),c=sub(point(i+16),a);
    const h=cross(ray,c),det=dot(b,h);
    if(Math.abs(det)<1e-10)continue;
    const s=sub(eye,a),u=dot(s,h)/det;
    if(u<0||u>1)continue;
    const q=cross(s,b),v=dot(ray,q)/det,t=dot(c,q)/det;
    if(v>=0&&u+v<=1&&t>0&&t<1)return true;
  }
  return false;
}
const room=MacarStone.build(game,true).visible(new Set([0])).filter(b=>b.ix===0&&b.other==null);
const bodies=game.items.filter(a=>a.dormant);
assert.equal(bodies.length,4);
for(const soft of [false,true]){
  const solids=room.concat(game.kinRemains.flatMap(m=>MacarFigures.draw(m,m.z,0,false,m.yaw,soft)));
  for(const a of bodies){
    const cards=markers(a,game.p),[x,y,z]=cards[1].centre;
    for(const {centre} of cards)
      assert(!solids.some(batch=>blocked(batch,centre)),a.act+' light obscured from spawn');
    assert(Math.abs(Math.hypot(x-a.x,y-a.y)-.75)<1e-8&&Math.abs(z-a.z-.215)<1e-8);
    assert(Math.abs(MacarWorld.bearing(game.p,{x,y})-MacarWorld.bearing(game.p,a))<1e-8);
  }
}
// At these approach angles a fixed offset can point at a different brother.
for(const [x,y] of [[32,63.735],[32,64.64],[31.662,64.502],[33.09,66.45]]){
  const p=game.p;
  Object.assign(p,{x,y,yaw:0});
  for(const a of bodies){
    const still=markers(a,p,true);
    const distance=MacarWorld.dist(p,a),offset=Math.min(.75,.35*distance);
    const bearing=MacarWorld.bearing(p,a);
    p.yaw=bearing;
    const target=game.nearby();
    if(distance<=3.35)assert.equal(target?.act,a.act);
    const turned=markers(a,p,true,1.2);
    for(let i=0;i<2;i++){
      const [x,y]=turned[i].centre;
      assert(Math.hypot(...sub(still[i].centre,turned[i].centre))<1e-8,'Light moved on turn');
      assert.equal(still[i].tone,turned[i].tone);
      assert(Math.abs(Math.hypot(x-a.x,y-a.y)-offset)<1e-8,'Near-body offset '+a.act);
      p.yaw=MacarWorld.bearing(p,{x,y});
      assert(Math.abs(p.yaw-bearing)<1e-8,'Light strayed from '+a.act);
      assert.equal(game.nearby()?.act,target?.act);
    }
  }
}
