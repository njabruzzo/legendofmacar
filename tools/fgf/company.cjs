// Verify melee damage recipients in recorded Chapel practice rooms.
'use strict';
const assert=require('node:assert/strict');
const {checkControls}=require('./matrix.cjs');

function attribution(rows){
  assert(rows.length,'no company trials');
  const {sha256,sprint}=rows[0],pairs=new Map();
  assert(sprint===undefined||sprint===true,'invalid sprint');
  assert(/^[a-f0-9]{64}$/.test(sha256),'invalid build');
  for(const row of rows){
    const {seed,input}=row;
    assert(Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff&&['keyboard','touch'].includes(input));
    assert(row.sha256===sha256&&row.sprint===sprint&&row.fixture==='room'&&
      row.company===1&&row.policy==='held'&&row.frameMs===20,'mixed company settings');
    checkControls(row);
    if(!pairs.has(seed))pairs.set(seed,{});
    const pair=pairs.get(seed);
    assert(!pair[input],'duplicate trial');
    const stats=pair[input]={Sweep:0,Slam:0,otherMacar:0,otherSpirit:0};
    let marked=0;
    for(const e of row.combat){
      if(e.kind!=='incoming')continue;
      assert.equal(e.ranged,false,'expected melee only');
      const {before,after,move,source,deployed}=e;
      assert(['target','other'].includes(source)&&typeof deployed==='boolean');
      assert(Array.isArray(before)&&Array.isArray(after)&&before.length>=2&&before.length===after.length&&
        before.every((hp,i)=>Number.isFinite(hp)&&Number.isFinite(after[i])&&hp>=after[i]&&after[i]>=0),
        'invalid party health');
      const [macar,spirit,...rest]=before.map((hp,i)=>hp-after[i]);
      assert(!deployed||before[1]>0,'deployed spirit has no HP');
      assert(e.taken===macar&&rest.every(n=>n===0),'inconsistent party damage');
      assert(!spirit||deployed,'damage to absent spirit');
      // Held attack never guards or dodges. Spatial misses skip receive().
      assert(source==='target'?e.result==='hit':['hit','miss'].includes(e.result),
        'unexpected held attack result');
      if(e.result==='miss'){
        assert(!macar&&!spirit,'unexpected damage without hit');
        continue;
      }
      if(source==='target'){
        assert(move==='Sweep'||move==='Slam','unknown marked attack');
        assert(!spirit&&macar>0&&macar===Math.min(before[0],move==='Sweep'?8:12),
          'marked hit must damage Macar alone');
        if(deployed){stats[move]++;marked++;}
      }else{
        assert((macar>0)!==(spirit>0),'expected one ordinary hit recipient');
        if(deployed)stats[spirit?'otherSpirit':'otherMacar']++;
      }
    }
    assert(marked,'no marked hits with a spirit present');
  }
  for(const pair of pairs.values())assert(pair.keyboard&&pair.touch,'missing paired input');
  for(const input of ['keyboard','touch']){
    for(const key of ['Sweep','Slam','otherSpirit'])
      assert([...pairs.values()].some(pair=>pair[input][key]),'missing deployed '+input+' '+key);
  }
  return {sha256,sprint,trials:Object.fromEntries(pairs)};
}
module.exports={attribution};
if(require.main===module){
  const lines=require('node:readline').createInterface({input:process.stdin,crlfDelay:Infinity});
  const rows=[];
  lines.on('line',line=>rows.push(JSON.parse(line)));
  lines.on('close',()=>console.log(JSON.stringify(attribution(rows))));
}
