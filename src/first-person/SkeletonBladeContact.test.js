'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const start=source.indexOf('function fighter(');
const load=new Function('quad','p','renderer',source.slice(start,source.indexOf('for(const m of g.corpses',start))+';return fighter');

// The contact light must follow the actual striking section of the sword,
// not an approximate point between Macar and the skeleton's torso.
for(const key of ['skeleton','fangedSkeleton'])
for(const soft of [true,false])
for(const yaw of [0,.7,Math.PI,-1.9])
for(const [wind,strike] of [[0,0],[.8,0],[0,1],[0,.3]]){
  const caps=[];
  const draw=load((key,a,b,c,d)=>{
    if(key==='iron'&&a===d)caps.push(a);
  },{x:1,y:-3},{soft});
  const actor={art:'skeleton',key,size:1.8,x:2,y:1,yaw};
  const contact=draw(actor,.4,0,wind,strike);
  assert.ok(contact,'Procedural blade contact is missing');
  assert.ok(caps.length>=2,'Blade end caps exist');
  for(const [i,axis] of ['x','y','z'].entries())
    assert.ok(Math.abs(contact[axis]-(caps[0][i]*.43+caps[1][i]*.57))<1e-10,
      key+' contact stays on the blade through its animation');
}
console.log('64 skeleton blade contact poses passed.');

// Chapel of Teeth, Macar standing level at 1.8 m. Keep the contact
// above the bottom fifth of the frame at the narrowest vertical FOV.
for(const soft of [true,false]){
  const draw=load(()=>{},{x:0,y:-1.8},{soft});
  const m={art:'skeleton',key:'fangedSkeleton',size:1.95,x:0,y:0,yaw:0};
  const contact=draw(m,.018,0,0,1);
  const depth=contact.y+1.8;
  assert.ok(depth>0);
  const screenY=.5+.5*1.74*(1.46-contact.z)/depth;
  assert.ok(screenY>.1&&screenY<.8,'Blade contact visible at standing eye height: '+screenY);
}
