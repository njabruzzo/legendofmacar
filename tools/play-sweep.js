#!/usr/bin/env node
'use strict';
/**
 * Long-running version of src/qa/PlayInvariants.test.js.
 *   node tools/play-sweep.js [--fuzz 300] [--campaigns 60] [--seconds 40] [--seed 1] [--pace 0] [--runes 1] [--kin mixed|yes|no] [--explore 0] [--json out.json]
 * Prints every broken rule with the options that reproduce it, then the
 * campaign's difficulty by floor. Exits 1 if a rule broke.
 *
 * The campaign bot aims perfectly and never blocks or dodges. --pace adds
 * seconds of hesitation before each attack and --runes 0 removes spells. Use
 * the results to compare floors or builds, not as human difficulty.
 */
const fs=require('node:fs');
const {campaign,fuzz}=require('../src/qa/PlaySim');
const args=process.argv.slice(2),option=(name,fallback)=>{
  const i=args.indexOf('--'+name);
  if(i<0)return fallback;
  if(args[i+1]===undefined)throw Error('--'+name+' needs a value');
  return typeof fallback==='number'?Number(args[i+1]):args[i+1];
};
const fuzzRuns=option('fuzz',300),campaigns=option('campaigns',60),seconds=option('seconds',40),first=option('seed',1),pace=option('pace',0),runes=option('runes',1),party=option('kin','mixed'),explore=option('explore',0),out=option('json','');
for(const [name,n] of Object.entries({fuzzRuns,campaigns,seconds,first,pace,runes,explore}))if(!Number.isFinite(n)||n<0)throw Error('Invalid '+name);

for(const [name,n] of Object.entries({fuzz:fuzzRuns,campaigns,seed:first}))if(!Number.isSafeInteger(n))throw Error('--'+name+' must be a whole number');
if(!(seconds>=1&&seconds<=3600))throw Error('--seconds must be from 1 to 3600');
if(!(pace>=0&&pace<=10))throw Error('--pace must be from 0 to 10');
for(const [name,n] of Object.entries({runes,explore}))if(n!==0&&n!==1)throw Error('--'+name+' must be 0 or 1');
if(!['mixed','yes','no'].includes(party))throw Error('--kin must be mixed, yes or no');
for(let i=0;i<args.length;i+=2)if(!['--fuzz','--campaigns','--seconds','--seed','--pace','--runes','--kin','--explore','--json'].includes(args[i]))throw Error('Unknown option '+args[i]);

const rates=[30,60,144],failures=[],started=Date.now();
const totals={ticks:0,saves:0,reloads:0,fights:0,deaths:0,kills:0};
function attempt(kind,options,play){
  try{return play(options);}
  catch(error){
    failures.push({kind,options,message:error.message});
    console.error('FAIL '+kind+'('+JSON.stringify(options)+')\n     '+error.message.replace(/\n/g,'\n     '));
  }
}
for(let i=0;i<fuzzRuns;i++){
  const r=attempt('fuzz',{seed:first+i,floor:1+i%10,hz:rates[i%3],seconds},fuzz);
  if(r)for(const key in totals)totals[key]+=r[key];
}
const floors=[],results=[];
for(let i=0;i<campaigns;i++){
  const r=attempt('campaign',{seed:first+i*7919,hz:rates[i%3],exit:['mixed','lift','stair'][Math.floor(i/3)%3],kin:party==='mixed'?i%4!==3:party==='yes',pace,runes:!!runes,explore:!!explore},campaign);
  if(!r)continue;
  results.push(r);
  for(const f of r.floors)(floors[f.floor-1]??=[]).push(f);
}
const mean=(rows,key)=>rows.reduce((n,r)=>n+r[key],0)/rows.length;
const table=floors.map((rows,i)=>({floor:i+1,deaths:rows.reduce((n,r)=>n+r.deaths,0),
  'damage % of health':+(100*rows.reduce((n,r)=>n+r.damage/r.max,0)/rows.length).toFixed(1),
  'fight s':+mean(rows,'combat').toFixed(1),'total s':+mean(rows,'seconds').toFixed(1),
  level:+mean(rows,'level').toFixed(1),potions:+mean(rows,'potions').toFixed(1),gold:+mean(rows,'gold').toFixed(0)}));
console.log('Fuzz · '+fuzzRuns+' runs',totals);
if(table.length){console.log('Campaigns · '+results.length+'/'+campaigns+' finished');console.table(table);}
console.log(failures.length+' failures in '+((Date.now()-started)/1000).toFixed(1)+' s');
if(out)fs.writeFileSync(out,JSON.stringify({node:process.version,fuzzRuns,campaigns,seconds,first,pace,runes:!!runes,explore:!!explore,party,totals,table,failures},null,1)+'\n');
if(failures.length)process.exitCode=1;
