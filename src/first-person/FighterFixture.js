'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const start=source.search(/\bconst\s+fighterDirections\s*=/);
const end=source.search(/\bconst\s+scene\s*=/);
const render=source.search(/\bfunction\s+render\s*\(/);
assert(start>=0&&start<end&&end<render,'Shared ring directions must be initialized before render');
// Evaluate only the shared table, once, outside the per-draw Math instrumentation.
const directions=new Function(source.slice(start,end)+'\nreturn fighterDirections;')();
const effectStart=source.indexOf('    function attackEffectRecovery(');
const effectEnd=source.indexOf('    function swingArc(',effectStart);
assert(effectStart>=0&&effectEnd>effectStart,'Expected attack effect helper before swing arc');
const effect=new Function(source.slice(effectStart,effectEnd)+'\nreturn attackEffectRecovery;')();
function compileRig(...args){
  return new Function('fighterDirections','attackEffectRecovery',...args).bind(null,directions,effect);
}
module.exports={source,compileRig};
