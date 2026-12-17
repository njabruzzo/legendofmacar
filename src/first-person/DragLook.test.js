'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('./Play.js'),'utf8');
const start=source.indexOf("  document.addEventListener('pointerdown',"),end=source.indexOf("  document.addEventListener('pointerover',",start);
assert(start>=0&&end>start);
function harness(){
  const listeners={},look=[],commands=[],game={};
  const document={pointerLockElement:null,addEventListener:(name,fn)=>listeners[name]=fn};
  const mouse={},pad={};
  new Function('document','game','mouse','pad','looks','commands',`
    let g={},panel='',manualLook=true,turn=null,thumb=null,attackPointer,blockPointer,blockButton=2;
    const innerWidth=1000,innerHeight=600;
    const stick={style:{removeProperty(){}},querySelector:()=>null};
    function audioStart(){}function dispatch(cmd){commands.push(cmd)}function look(...args){looks.push(args)}
    ${source.slice(start,end)}
  `)(document,game,mouse,pad,look,commands);
  return {document,game,mouse,pad,look,commands,event(type,options={}){
    listeners[type]({type,pointerType:'mouse',pointerId:1,button:type==='pointerdown'?0:-1,buttons:1,
      clientX:700,clientY:100,target:{closest:()=>null},...options});
  }};
}
for(const buttons of [0,2]){
  const h=harness();h.event('pointerdown');h.event('pointermove',{clientX:720});
  assert.equal(h.look.length,1,'Held mouse drag looks normally');
  // No pointerup reached the document. Neither no buttons nor right-only
  // buttons may keep the old left-button drag alive.
  h.event('pointermove',{clientX:770,buttons});
  h.event('pointermove',{clientX:800,buttons:0});
  assert.equal(h.look.length,1,'Released mouse drag must stop rotating');
  h.event('pointerup',{buttons:0});assert.equal(h.commands.length,0,'Reconciliation must not synthesize a click');
  h.event('pointerdown');h.event('pointermove',{clientX:725});assert.equal(h.look.length,2,'A new press rearms drag');
}
{
  const h=harness();h.event('pointerdown');h.event('pointerup',{buttons:0});
  assert.deepEqual(h.commands,['attack'],'A normal manual-look click still attacks');
}
{
  const h=harness();h.event('pointerdown');h.event('pointermove',{pointerId:2,buttons:0});
  h.event('pointermove',{clientX:725});assert.equal(h.look.length,1,'Another pointer cannot cancel a held drag');
  h.event('pointercancel',{buttons:0});h.event('pointermove',{clientX:750});assert.equal(h.look.length,1);
}
{
  const h=harness();h.event('pointerdown',{pointerType:'touch',buttons:0});
  h.event('pointermove',{pointerType:'touch',buttons:0,clientX:725});
  assert.deepEqual(h.look,[[25,0,true]],'Touch look remains valid with buttons=0');
  h.event('pointercancel',{pointerType:'touch',buttons:0});
  assert.equal(h.commands.length,0);
}
{
  const h=harness();h.event('pointerdown',{pointerType:'touch',clientX:100,clientY:400,buttons:0});
  h.event('pointermove',{pointerType:'touch',clientX:100,clientY:350,buttons:0});
  assert.equal(h.pad.forward,1,'Touch movement remains valid with buttons=0');
  h.event('pointerup',{pointerType:'touch',buttons:0});assert.equal(h.pad.forward,0);
}
{
  const h=harness();h.document.pointerLockElement=h.game;
  h.event('pointerdown');assert.equal(h.mouse.attack,true);
  h.event('pointermove',{buttons:0,clientX:750});assert.equal(h.mouse.attack,false);
  assert.equal(h.look.length,0,'Pointer lock still routes look through mousemove');
  assert.deepEqual(h.commands,['attack']);
}
console.log('Manual drag release: no-button/right-only reconciliation, fresh press, click attack, touch, pointer identity/cancel and pointer lock passed');
