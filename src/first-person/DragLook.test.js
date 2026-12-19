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
    const pendingGuard=new Set();
    const sneakHeld=()=>!!thumb?.sneak;
    function hud(){mouse.refreshes=(mouse.refreshes||0)+1;}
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
  assert.equal(h.mouse.refreshes,1,"Refresh the aim already applied before cancellation");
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


{
  const h=harness();
  const touch=(type,id,x,y)=>h.event(type,{pointerType:'touch',pointerId:id,clientX:x,clientY:y,buttons:0});
  touch('pointerdown',1,100,400);
  touch('pointermove',1,100,350);
  touch('pointerdown',2,700,200);
  touch('pointermove',2,725,200);
  touch('pointerdown',3,800,200);
  touch('pointermove',3,850,200);
  touch('pointermove',2,750,200);
  assert.deepEqual(h.look,[[25,0,true],[25,0,true]],'An extra look contact must not steal or rotate the camera');
  touch('pointerup',3,850,200);
  touch('pointerdown',4,120,410);
  touch('pointermove',4,150,410);
  assert.equal(h.pad.forward,1,'Extra movement contact must not steal the joystick');
  touch('pointermove',2,775,200);
  assert.equal(h.look.length,3,'Original look contact survives an extra movement contact');
  touch('pointerup',4,150,410);
  touch('pointerup',2,775,200);
  touch('pointerdown',5,800,200);
  touch('pointermove',5,820,200);
  assert.equal(h.look.length,4,'Fresh look contact works after release');
  touch('pointercancel',1,100,350);
  assert.equal(h.pad.forward,0,'Original movement contact releases normally');
}
{
  const h=harness();
  h.event('pointerdown',{pointerType:'touch',pointerId:1,clientX:100,clientY:400,buttons:0});
  h.event('pointerdown',{pointerType:'touch',pointerId:2,clientX:150,clientY:410,buttons:0});
  h.event('pointermove',{pointerType:'touch',pointerId:2,clientX:180,clientY:410,buttons:0});
  assert.equal(h.look.length,0,'A second movement-zone touch never initiates look');
}

for(const releaseGuardFirst of [false,true])for(const drag of [false,true]){
  const h=harness();
  h.event('pointerdown',{button:2,buttons:2});
  h.event('pointermove',{button:0,buttons:3});
  const clientX=drag?735:700;
  if(drag)h.event('pointermove',{buttons:3,clientX});
  assert.deepEqual(h.look,drag?[[35,0,false]]:[]);
  assert(h.mouse.block);
  h.event('pointermove',{button:releaseGuardFirst?2:0,buttons:releaseGuardFirst?1:2,clientX});
  assert.equal(h.mouse.block,!releaseGuardFirst);
  h.event('pointerup',{button:releaseGuardFirst?0:2,buttons:0,clientX});
  assert(!h.mouse.block);
  assert.deepEqual(h.commands,[],'A guard-first drag or tap never swings the maul');
}

for(const guardFirst of [false,true]){
  const h=harness();
  h.event('pointerdown',{button:guardFirst?2:0,buttons:guardFirst?2:1});
  h.event('pointermove',{button:guardFirst?0:2,buttons:3});
  h.event('pointermove',{button:0,buttons:2,clientX:740});
  assert.deepEqual(h.look.filter(([x,y])=>x||y),[[40,0,false]]);
  assert(h.mouse.block);
  h.event('pointermove',{buttons:2,clientX:760});
  h.event('pointerup',{button:2,buttons:0,clientX:770});
  assert.equal(h.look.filter(([x,y])=>x||y).length,1);
  assert.deepEqual(h.commands,[]);
}
