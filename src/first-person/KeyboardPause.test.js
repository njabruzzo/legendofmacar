'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('./Play'),'utf8');
const section=(start,end)=>{
  const a=source.indexOf(start),b=source.indexOf(end,a);
  assert.ok(a>=0&&b>a);
  return source.slice(a,b);
};
const handlers={},calls=[];
const style={removeProperty(){}};
const context={document:{addEventListener(type,fn){handlers[type]=fn;}},
  g:{time:0,nearby:()=>null},panel:'',guideUntil:0,
  pendingGuard:new Set(),held:new Map(),mouse:{},pad:{},stick:{style,querySelector:()=>({style})},
  turn:null,thumb:null,attackPointer:null,blockPointer:null,
  audioStart(){},dispatch(...args){calls.push(args);}};
vm.createContext(context);
vm.runInContext(section('  function clearInput(){','  function release(){')+
  section("  document.addEventListener('keydown',e=>{","  game.addEventListener('contextmenu'"),context);
function press(key,repeat=false){
  let prevented=false;
  handlers.keydown({key,repeat,target:{},preventDefault(){prevented=true;}});
  return prevented;
}
for(const key of ['w','2','1','shift','arrowright','pageup']){
  calls.length=0;
  assert.equal(press(key),true);
  assert.ok(context.held.has(key),'fresh key '+key);
  assert.equal(press(key,true),true);
  assert.ok(context.held.has(key),'normal repeat '+key);
  context.clearInput();
  context.panel='menu';
  press(key,true);
  context.panel='';
  assert.equal(press(key,true),true);
  assert.ok(!context.held.has(key),'repeat after pause rearmed '+key);
  assert.equal(calls.length,key==='1'?1:0,'no attack on repeat');
  handlers.keyup({key});
  press(key);
  assert.ok(context.held.has(key),'new press after release '+key);
  handlers.keyup({key});
  assert.ok(!context.held.has(key),'keyup '+key);
}
console.log('Keyboard pause: held input does not rearm until a fresh press');
