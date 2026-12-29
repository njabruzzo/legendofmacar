'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('./Play'),'utf8');
const start=source.indexOf("  document.addEventListener('keydown',e=>{");
const end=source.indexOf("  document.addEventListener('keyup'",start);
let handler;
const calls=[];
const context={modal:{contains:target=>target.inDialog},document:{addEventListener(type,fn){assert.equal(type,'keydown');handler=fn;}},
  g:{canChooseRing:false,time:0,nearby:()=>null},panel:'',detail:null,guideUntil:0,
  held:new Map(),audioStart(){},dispatch(...args){calls.push(args);},close(){calls.push(['close']);}};
const ringPolicy=source.slice(source.indexOf('  function ringChoiceOpen('),source.indexOf('  function keepsake('));
vm.runInNewContext(ringPolicy+source.slice(start,end),context);
function key(key,overrides={}){
  calls.length=0;let prevented=false;
  handler({key,repeat:false,target:{},preventDefault(){prevented=true;},...overrides});
  return {prevented,calls:[...calls]};
}
assert.deepEqual(key('Tab'),{prevented:true,calls:[['pack',undefined]]});
assert.deepEqual(key('Tab',{repeat:true}),{prevented:true,calls:[]});
assert.deepEqual(key('Tab',{shiftKey:true}),{prevented:false,calls:[]},'Shift+Tab reaches HUD controls');
const focused={matches:selector=>selector==='button[data-cmd]:focus-visible'};
assert.deepEqual(key('Tab',{target:focused}),{prevented:false,calls:[]},'Tab moves between HUD buttons');
assert.deepEqual(key('Tab',{target:{...focused,inDialog:true}}),{prevented:true,calls:[['pack',undefined]]},
  'Focus left in the closed dialog must not divert Tab to the HUD');
for(const panel of ['pack','menu','speech','dead','won']){
  context.panel=panel;
  for(const modifiers of [{},{shiftKey:true},{repeat:true},{shiftKey:true,repeat:true}])
    assert.deepEqual(key('Tab',modifiers),{prevented:false,calls:[]},panel+' preserves native focus navigation');
  assert.deepEqual(key('Enter'),{prevented:false,calls:[]},panel+' preserves button activation');
  assert.deepEqual(key('Escape'),{prevented:false,calls:[]},panel+' leaves dismissal to dialog cancel handler');
  assert.deepEqual(key('Escape',{repeat:true}),{prevented:true,calls:[]},panel+' stays open while Escape is held');
}
context.panel='pack';
for(const toggle of ['i','p'])assert.deepEqual(key(toggle),{prevented:false,calls:[['close']]});
context.panel='menu';
assert.deepEqual(key('ArrowRight',{target:{type:'range'}}),{prevented:false,calls:[]});
console.log('Modal keyboard: native Tab navigation, gameplay shortcut and existing modal actions preserved');
