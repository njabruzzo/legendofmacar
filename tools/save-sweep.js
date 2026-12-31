#!/usr/bin/env node
'use strict';
/**
 * Every case behind src/qa/SaveDamage.test.js: about 15,000 page boots.
 *   node tools/save-sweep.js [part/parts]     for example 1/2 and 2/2 on two cores
 * Lists faults, then the fields whose damage makes the page refuse a slot.
 */
const {cases,confirm,kind}=require('../src/qa/SaveDamage');
const [,part,parts]=/^([1-9]\d?)\/([1-9]\d?)$/.exec(process.argv[2]||'1/1')||[];
if(!part||+part>+parts)throw Error('Use part/parts, such as 1/2');
(async()=>{
  const refused=new Map(),started=Date.now();
  let total=0,kept=0,faults=0;
  for(const {label,path,value,state} of cases({every:+parts,offset:part-1})){
    const r=await confirm(state);
    total++;kept+=r.kept;
    if(r.fault){faults++;console.log('FAIL '+label+'\n     '+r.fault.stage+': '+r.fault.message);}
    if(!r.kept){
      const field=path.map((key,i)=>typeof key==='number'||/^\d+$/.test(key)?'*':key).join('.');
      if(!refused.has(field))refused.set(field,new Set());
      refused.get(field).add(kind(value));
    }
  }
  console.log('Refused slots by field');
  for(const [field,values] of refused)console.log('  '+field+': '+[...values].join(' '));
  console.log(total+' damaged saves · '+kept+' resumed · '+(total-kept)+' refused · '+faults+' faults · '+((Date.now()-started)/1000).toFixed(0)+' s');
  if(faults)process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1;});
