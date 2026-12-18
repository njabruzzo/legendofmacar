'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
function exercise(source,assert){
 const start=source.indexOf("  document.addEventListener('pointerdown',");
 const stop=source.indexOf("  document.addEventListener('pointerover',",start);
 assert(start>=0&&stop>start,'pointer handlers located');
 const setup=source.slice(start,stop);
 const listeners={};
 const document={pointerLockElement:null,addEventListener:(name,fn)=>listeners[name]=fn};
 const game={},mouse={attack:false,block:false},calls=[];
 const env=new Function('document','game','mouse','calls',`
 const pendingGuard=new Set();
 let g={},panel=null,manualLook=true,turn=null,thumb=null,attackPointer=null,blockPointer=null,blockButton=2;
 function audioStart(){} function dispatch(cmd){calls.push(cmd)} function look(){}
 ${setup}
 `);
 env(document,game,mouse,calls);
 function event(type,{button=0,buttons=1,cmd='',id=1,pointerType='mouse'}={}){
   listeners[type]({type,clientX:10,clientY:10,pointerType,pointerId:id,button,buttons,target:{closest:()=>cmd?{dataset:{cmd}}:null}});
 }
 event('pointerdown',{cmd:'guard',button:1,buttons:4});
 assert(!mouse.block,'middle mouse does not activate guard');
 event('pointerdown',{cmd:'guard'});
 assert(mouse.block,'left mouse guard starts');
 event('pointermove',{button:-1});
 assert(mouse.block,'left mouse guard survives movement');
 event('pointerup',{buttons:0});
 assert(!mouse.block,'left mouse guard releases');
 document.pointerLockElement=game;
 event('pointerdown',{button:2,buttons:2});
 event('pointermove',{button:-1,buttons:2});
 assert(mouse.block,'right mouse guard survives movement');
 event('pointermove',{button:-1,buttons:0});
 assert(!mouse.block,'right mouse guard releases on chord change');
 event('pointerdown',{cmd:'guard'});
 event('pointercancel',{buttons:0});
 assert(!mouse.block,'cancel releases guard');
 event('pointerdown',{cmd:'attack'});
 assert(mouse.attack,'attack starts');
 event('pointerup',{buttons:0});
 assert(!mouse.attack,'attack releases');
 assert(calls.length===1&&calls[0]==='attack','guard never dispatches an attack');
 document.pointerLockElement=null;
 for(const rightFirst of [true,false]){
   event('pointerdown',{});
   event('pointermove',{button:2,buttons:3});
   assert(mouse.block,'right click guards during drag-look');
   event('pointermove',{button:rightFirst?2:0,buttons:rightFirst?1:2});
   assert(mouse.block===!rightFirst,'only the right release ends guard');
   event('pointerup',{button:rightFirst?0:2,buttons:0});
   assert(!mouse.block&&calls.length===1,'a guard chord never becomes a tap attack');
 }
 for(const rightFirst of [true,false]){
   const before=calls.length;
   event('pointerdown',{cmd:'attack'});
   event('pointermove',{button:2,buttons:3});
   assert(mouse.attack&&mouse.block,'right-click queues guard while holding Strike');
   event('pointermove',{button:rightFirst?2:0,buttons:rightFirst?1:2});
   assert(mouse.attack===rightFirst&&mouse.block!==rightFirst,'each button releases independently');
   event('pointerup',{button:rightFirst?0:2,buttons:0});
   assert(!mouse.attack&&!mouse.block&&calls.length===before+1,'no repeated attack or stuck guard');
 }
 const touch=(type,id,cmd='')=>event(type,{id,cmd,pointerType:'touch',buttons:type==='pointerdown'?1:0});
 for(const action of ['attack','guard']){
   const held=action==='attack'?'attack':'block';
   const before=calls.length;
   touch('pointerdown',10,action);
   touch('pointerdown',11,action);
   touch('pointerup',11);
   assert(mouse[held],action+' must remain held by its first contact');
   touch('pointercancel',10);
   assert(!mouse[held],action+' releases when owner cancels');
   touch('pointerdown',12,action);
   assert(mouse[held],action+' can be rearmed');
   touch('pointerup',12);
   assert(!mouse[held],action+' releases normally');
   assert(calls.length===before+(action==='attack'?2:0),'ignored contacts do not dispatch attacks');
 }
 const beforeLock=calls.length;
 for(const button of [1,2]){
   event('pointerdown',{cmd:'lock',button,buttons:button===1?4:2});
   event('pointerup',{button,buttons:0});
 }
 assert(calls.length===beforeLock,'secondary mouse buttons must not toggle tracking');
 event('pointerdown',{cmd:'lock'});
 event('pointerup',{buttons:0});
 touch('pointerdown',15,'lock');
 touch('pointerup',15);
 assert(calls.slice(beforeLock).join(',')==='lock,lock','primary mouse and touch toggle tracking once each');
 touch('pointerdown',13,'attack');
 touch('pointerdown',14,'guard');
 assert(mouse.attack&&mouse.block,'separate combat controls can be held independently');
 touch('pointerup',14);
 assert(mouse.attack&&!mouse.block,'releasing guard does not stop the attack');
 touch('pointerup',13);
 assert(!mouse.attack,'attack owner releases independently');
}
exercise(fs.readFileSync(require.resolve('./Play.js'),'utf8'),assert);
console.log('Pointer guard honors the initiating button, movement and cancellation.');
