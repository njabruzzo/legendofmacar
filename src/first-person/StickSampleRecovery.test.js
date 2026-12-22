'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./Play'),'utf8');
const sample=source.slice(source.indexOf('  const stickDeadZone='),source.indexOf('  function dragDistance'));
const releaseStart=source.indexOf('    if(e.pointerId===thumb?.id){',source.indexOf('  function up(e)'));
const release=source.slice(releaseStart,source.indexOf('    if(e.pointerId===attackPointer)',releaseStart));
function fixture(){
  // Use the real gesture handlers with isolated DOM and input dependencies.
  const scope=new Function('thumb','pad','mouse','held','stick','sneakHeld',sample+'\n'+
    'return {sampleStick,finish(e){const tap=mouse.promptTap;'+release+'},state:()=>({thumb,pad,mouse})};');
  const stick={className:'active',querySelector:()=>null,style:{removeProperty(){}}};
  return scope({id:1,x:100,y:100,at:10,canTap:true,sampled:false},{side:0,forward:0},{},new Set(),stick,()=>false);
}
const event=(x,y,at,type='pointermove')=>({pointerId:1,clientX:x,clientY:y,timeStamp:at,type});
const bad=[event(NaN,40,30),event(160,Infinity,30),event(160,100,NaN),
  event(160,100,Infinity),event(Number.MAX_VALUE,-Number.MAX_VALUE,30),event(undefined,100,30)];
for(const sample of bad){
  const a=fixture(),b=fixture();
  for(const f of [a,b])f.sampleStick(event(150,90,20));
  const before=JSON.stringify(a.state());
  a.sampleStick(sample);
  assert.equal(JSON.stringify(a.state()),before,'Invalid move must preserve active vector and timing');
  for(const f of [a,b])f.sampleStick(event(105,50,40));
  assert.deepEqual(a.state(),b.state(),'Valid movement must resume without a timing jump');
  a.finish({...sample,type:'pointerup'});
  assert.equal(a.state().thumb,null,'Invalid release still clears ownership');
  assert.deepEqual(a.state().pad,{side:0,forward:0});
  assert.equal(a.state().mouse.stride,undefined,'Invalid release must not replay movement');
  assert.equal(a.state().mouse.padTap,undefined);
}
const short=fixture();
short.sampleStick(event(150,100,20));short.finish(event(150,100,40,'pointerup'));
assert.equal(short.state().mouse.stride.start,20);
const tap=fixture();tap.finish(event(102,101,40,'pointerup'));
assert.equal(tap.state().mouse.padTap.at,40);
console.log('Pointer faults preserve active stick state, reject invalid release replay and retain ordinary drag/tap behavior');

// Legacy input adapters can omit timestamps. Only the direction is known.
const untimed=fixture();
untimed.sampleStick(event(150,100,20));
untimed.sampleStick(event(100,40));
assert.equal(untimed.state().pad.forward,1);
assert.equal(untimed.state().thumb.paceChanges,null);
untimed.finish(event(100,40,50,'pointerup'));
assert.equal(untimed.state().mouse.stride,undefined);
assert.equal(untimed.state().mouse.padTap,undefined);
