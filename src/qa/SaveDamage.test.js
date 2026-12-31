'use strict';
/**
 * One damaged field must never crash the page, break a play rule or destroy
 * the only copy of a campaign. This samples the cases, favoring containers,
 * with strides that share no factor with the 12 test values. Every case: node tools/save-sweep.js
 */
const assert=require('node:assert/strict');
const {cases,confirm,corpus}=require('./SaveDamage');

(async()=>{
  // Undamaged saves must load, or refusing everything would pass.
  for(const [name,state] of Object.entries(corpus())){
    const {kept,fault}=await confirm(state);
    assert.equal(fault,null,name+': '+fault?.stack);
    assert(kept,name+' was refused undamaged');
  }
  const counts={kept:0,refused:0};
  for(const {label,state} of cases({every:97,shallow:5})){
    const {kept,fault}=await confirm(state);
    assert.equal(fault,null,label+'\n'+fault?.stack);
    counts[kept?'kept':'refused']++;
  }
  assert(counts.kept>150&&counts.refused>10,JSON.stringify(counts));
  console.log('Damaged saves · '+counts.kept+' resumed, '+counts.refused+' refused with the original kept');
})().catch(error=>{console.error(error);process.exitCode=1;});
