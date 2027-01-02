'use strict';
const assert=require('node:assert/strict');
const {attribution}=require('./company.cjs');

function hit(move,before,after,source='target'){
  return {kind:'incoming',move,source,result:'hit',ranged:false,deployed:true,
    before,after,taken:before[0]-after[0]};
}
const rows=['keyboard','touch'].map(input=>({
  input,sha256:'a'.repeat(64),policy:'held',seed:101,fixture:'room',company:1,frameMs:20,
  end:{ms:1000},controls:[{cmd:'attack',on:true,ms:0},{cmd:'attack',on:false,ms:1000}],
  combat:[hit('Sweep',[18,20],[10,20]),hit('Sweep',[10,20],[10,18],'other'),
    hit('Slam',[10,18],[0,18])]
}));
assert.deepEqual(attribution(rows).trials[101].keyboard,{Sweep:1,Slam:1,otherMacar:0,otherSpirit:1});
assert.throws(()=>attribution(rows.slice(1)),/paired/);
function reject(change,error){
  const copy=structuredClone(rows);
  change(copy[0].combat);
  assert.throws(()=>attribution(copy),error);
}
reject(c=>c[0]=hit('Sweep',[18,20],[18,12]),/Macar alone/);
reject(c=>c[2]=hit('Slam',[10,18],[2,18]),/Macar alone/);
reject(c=>c[1].deployed=false,/absent spirit/);
reject(c=>c.splice(1,1),/keyboard otherSpirit/);
reject(c=>c[0].taken=0,/inconsistent/);
reject(c=>c[1]=hit('Sweep',[10,20],[9,18],'other'),/one ordinary/);
reject(c=>c.push({...hit('Sweep',[2,18],[2,18]),result:'miss'}),/unexpected held/);
reject(c=>delete c[1].result,/unexpected held/);
console.log('Company checks passed');
