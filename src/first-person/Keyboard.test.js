// Exercise the real keyboard listeners without loading artwork or starting the game.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const source=readFileSync(__dirname+'/Play.js','utf8');
const handlers={};
const target={addEventListener(){},style:{removeProperty(){}},querySelector(){return null;}};
const env={
  document:{getElementById:()=>target,addEventListener:(name,fn)=>{handlers[name]=fn;}},
  window:target,matchMedia:()=>({matches:false}),
  MacarWorld:{},MacarFirst:{},MacarView:{},Chambers:{}
};
vm.runInNewContext(source.slice(0,source.indexOf('  boot().catch'))+`
  g={time:0};audioStart=dispatch=()=>{};
  Object.assign(globalThis,{inputs,clearInput});
})();`,env);
const down=(key,code,repeat=false)=>handlers.keydown({key,code,repeat,preventDefault(){}});
const up=(key,code)=>handlers.keyup({key,code});

for(const [key,shifted,action] of [['1','!','attack'],['2','@','block']]){
  down(key,'Digit'+key);
  down('Shift','ShiftLeft');
  assert.ok(env.inputs()[action]);
  up(shifted,'Digit'+key);
  assert.ok(!env.inputs()[action],action+' must end on a shifted key release');
  assert.ok(env.inputs().run);
  up('Shift','ShiftLeft');

  // Sprint first, then press the combat key and release Shift before it.
  down('Shift','ShiftLeft');
  down(shifted,'Digit'+key);
  assert.ok(env.inputs()[action],action+' must start while sprinting');
  up('Shift','ShiftLeft');
  assert.ok(env.inputs()[action]);
  up(key,'Digit'+key);
  assert.ok(!env.inputs()[action]);
}
down('Shift','ShiftLeft');
down('Shift','ShiftRight');
up('Shift','ShiftRight');
assert.ok(env.inputs().run);
up('Shift','ShiftLeft');
assert.ok(!env.inputs().run);
down('w','KeyW');
env.clearInput();
down('w','KeyW',true);
assert.equal(env.inputs().forward,0);
down('w');
assert.equal(env.inputs().forward,1);
up('W');
assert.equal(env.inputs().forward,0);
