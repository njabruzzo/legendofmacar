'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./Play'),'utf8');
const handlers={}, game={}, mouse={}, actions=[];
const document={pointerLockElement:game,addEventListener(name,fn){handlers[name]=fn;}};
const start=source.indexOf("document.addEventListener('pointerdown'");
const end=source.indexOf("document.addEventListener('pointerover'",start);
require('node:vm').runInNewContext(source.slice(start,end),{
  document,game,mouse,g:{},panel:'',audioStart(){},dispatch(action){actions.push(action);},
  pendingGuard:new Set(),thumb:null,turn:null,attackPointer:null,blockPointer:null
});
function fire(type,button,buttons){
  handlers[type]({pointerType:'mouse',pointerId:1,target:{closest(){return null;}},button,buttons});
  assert.equal(!!mouse.attack,!!(buttons&1));
  assert.equal(!!mouse.block,!!(buttons&2));
}
for(const first of [0,2])for(const released of [0,2]){
  actions.length=0;
  fire('pointerdown',first,first===0?1:2);
  fire('pointermove',2-first,3);
  fire('pointermove',-1,3);
  fire('pointermove',released,released===0?2:1);
  fire('pointerup',2-released,0);
  assert.deepEqual(actions,['attack']);
}
fire('pointerdown',1,4);
fire('pointerup',1,0);
