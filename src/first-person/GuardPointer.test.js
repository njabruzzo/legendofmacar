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
 let g={},panel=null,manualLook=true,turn=null,thumb=null,attackPointer=null,blockPointer=null,blockButton=2;
 function audioStart(){} function dispatch(cmd){calls.push(cmd)} function look(){}
 ${setup}
 `);
 env(document,game,mouse,calls);
 function event(type,{button=0,buttons=1,cmd='',id=1}={}){
   listeners[type]({type,pointerType:'mouse',pointerId:id,button,buttons,target:{closest:()=>cmd?{dataset:{cmd}}:null}});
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
}
exercise(fs.readFileSync(require.resolve('./Play.js'),'utf8'),assert);
console.log('Pointer guard honors the initiating button, movement and cancellation.');
