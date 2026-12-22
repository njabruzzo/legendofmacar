'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
// Exercise the actual input boundary without initializing campaign or browser assets.
const root={MacarFirst:{Game:class{},actions:{}},Chambers:{kin:[]},MacarMaul:{timing:{}}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'Underworld.js'),'utf8'),root);
function check(Expedition,assert){
  const proto=Expedition.prototype;
  const invalid=[NaN,Infinity,-Infinity,'1',{},true];
  let cases=0;
  for(const bad of invalid){
    for(const axis of ['yaw','pitch']){
      const g={p:{yaw:.25,pitch:.2},s:{}};
      const expected={p:{...g.p},s:{}};
      const dx=axis==='yaw'?bad:.4,dy=axis==='pitch'?bad:-.3;
      proto.face.call(expected,axis==='yaw'?0:dx,axis==='pitch'?0:dy);
      proto.face.call(g,dx,dy);
      assert(g.p.yaw===expected.p.yaw&&g.p.pitch===expected.p.pitch&&g.s.dir===expected.s.dir,'look '+axis+' '+String(bad));
      cases++;
    }
    for(const axis of ['side','forward','turn','tilt']){
      const input=Object.freeze({side:.3,forward:-.4,turn:.5,tilt:-.6,attack:true,[axis]:bad});
      let received;
      const g={s:{},heldStrikeDelay:0,stepToContact(dt,i,attack){received=i;assert(dt===.016&&attack,'step timing');}};
      proto.tick.call(g,.016,input);
      assert(received!==input&&received[axis]===0,'invalid '+axis+' '+String(bad));
      for(const key of ['side','forward','turn','tilt','attack'])if(key!==axis)assert(received[key]===input[key],'preserve '+key);
      cases++;
    }
  }
  for(const input of [{},Object.freeze({side:-1,forward:1,turn:.1,tilt:-.2,block:true}),{forward:0,side:null}]){
    let received;
    proto.tick.call({s:{},stepToContact(dt,i){received=i;}},.016,input);
    assert(received===input,'normal input identity');cases++;
  }
  return cases;
}
console.log('Finite controller and pointer input: '+check(root.MacarWorld.Expedition,assert)+' cases');
