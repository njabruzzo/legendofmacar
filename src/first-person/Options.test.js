'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./Play'),'utf8');
const start=source.indexOf('  const savedOptions=read(tools)');
const end=source.indexOf('  let air,pan,grain',start);
assert.ok(start>=0&&end>start);
const normalize=new Function('read','tools','matchMedia','record',
  source.slice(start,end)+';return opts');
function options(saved,reduced=false){
  return normalize(()=>saved,'options',()=>({matches:reduced}),
    value=>value!==null&&typeof value==='object'&&!Array.isArray(value));
}
for(const invalid of [null,undefined,0,[],{},true,'<b>bad</b>','__proto__','constructor']){
  const actual=options({creatures:invalid,speed:invalid});
  assert.equal(actual.creatures,'Hybrid','Invalid creature mode returns to Hybrid');
  assert.equal(actual.speed,'Normal','Invalid speed returns to Normal');
}
for(const creatures of ['Hybrid','Painted','Prototype'])for(const speed of ['Normal','Fast','Slow']){
  const actual=options({creatures,speed,sound:false,quiet:true,levels:{music:0,ambience:90,effects:40}});
  assert.equal(actual.creatures,creatures);
  assert.equal(actual.speed,speed);
  assert.equal(actual.sound,false);
  assert.equal(actual.quiet,true);
  assert.deepEqual(actual.levels,{music:0,ambience:90,effects:40});
}
assert.equal(options(null,true).quiet,true);
assert.equal(options(null).creatures,'Hybrid');
assert.equal(options(null).speed,'Normal');

// Native range inputs default to a step of one. Match the stored value,
// audible gain and visible percentage after restoring fractional preferences.
for(const [value,expected] of [[0.49,0],[0.5,1],[42.49,42],[42.5,43],[99.5,100],[-0.5,0],[100.5,100]]){
  const actual=options({levels:{music:value,ambience:value,effects:value}});
  assert.deepEqual(actual.levels,{music:expected,ambience:expected,effects:expected});
}
