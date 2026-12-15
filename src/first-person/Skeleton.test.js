'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const code=source.slice(source.indexOf('const rigged='),source.indexOf('for(const m of g.corpses',source.indexOf('const rigged=')));
function render(key,fall=0,wind=0,strike=0,yaw=0){
  const points=[],m={x:0,y:0,art:'skeleton',key,size:1.8,yaw};
  function quad(tex,a,b,c,d){points.push(...a,...b,...c,...d);}
  const load=new Function('quad','p','style','renderer',code+';return {fighter,rigged}');
  const api=load(quad,{x:0,y:2},'Hybrid',{soft:false});
  assert.ok(api.rigged(m));
  assert.ok(!load(quad,{},'Painted',{}).rigged(m));
  assert.ok(!load(quad,{},'Hybrid',{soft:true}).rigged(m));
  api.fighter(m,0,fall,wind,strike);
  assert.ok(points.length>0&&points.every(Number.isFinite));
  return points;
}
const idle=render('skeleton');
assert.ok(render('fangedSkeleton').length>idle.length);
const span=(points,k)=>{
  const axis=points.filter((_,i)=>i%3===k);
  return Math.max(...axis)-Math.min(...axis);
};
assert.ok(span(render('skeleton',Math.PI/2),2)<span(idle,2)*.5);
assert.ok(span(render('skeleton',0,0,1),1)>span(idle,1));
assert.ok(span(render('skeleton',0,1),2)>span(idle,2));
assert.ok(Math.abs(span(render('skeleton',0,0,0,Math.PI/2),0)-span(idle,1))<1e-6);
