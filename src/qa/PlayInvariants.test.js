'use strict';
/**
 * Whole-game regression: random input and defeat on every floor, then complete
 * campaigns at 30, 60 and 144 Hz. See PlaySim.js for the audited rules.
 * Larger runs: node tools/play-sweep.js
 */
const assert=require('node:assert/strict');
const {Auditor,campaign,defeat,fresh,fuzz}=require('./PlaySim');

// The auditor itself must notice damage before its silence means anything.
for(const [name,harm,rule] of [
  ['pose',g=>{g.p.x=NaN;},/non-finite pose/],
  ['wall',g=>{g.p.x-=40;},/solid stone/],
  ['stamina',g=>{g.p.stamina=-1;},/Stamina/],
  ['health',g=>{g.s.party[0].hp=g.s.party[0].max+1;},/health/],
  ['experience',g=>{g.s.xp--;},/Experience fell/],
  ['progress',g=>{g.floor.visited.pop();},/forgotten/]
]){
  const g=fresh(1),audit=new Auditor(g);
  audit.step(g);
  harm(g);
  assert.throws(()=>audit.step(g),rule,'Auditor missed bad '+name);
}
{
  const g=fresh(1),audit=new Auditor(g);
  audit.deep(g);
  g.s.bag.gp=NaN;
  assert.throws(()=>audit.deep(g),/Save contains s\.bag\.gp/);
}

function run(label,play){
  try{return play();}
  catch(error){error.message=label+'\n'+error.message;throw error;}
}
const rates=[30,60,144],total={ticks:0,saves:0,reloads:0,fights:0};
for(let i=0;i<40;i++){
  const options={seed:101+i*37,floor:1+i%10,hz:rates[i%3],seconds:20};
  const r=run('fuzz('+JSON.stringify(options)+')',()=>fuzz(options));
  assert.equal(r.floor,options.floor,'Fuzz started on the wrong floor');
  for(const key in total)total[key]+=r[key];
}
// Guard against a harness that quietly stops playing.
assert(total.ticks>40000&&total.saves>300&&total.reloads>50&&total.fights>20,JSON.stringify(total));

for(let floor=1;floor<=10;floor++){
  const options={seed:floor*53,floor,hz:rates[floor%3]};
  run('defeat('+JSON.stringify(options)+')',()=>defeat(options));
}

for(const options of [{seed:2026,hz:30,exit:'stair'},{seed:2027,hz:60,exit:'lift',kin:false},{seed:2028,hz:144}]){
  const r=run('campaign('+JSON.stringify(options)+')',()=>campaign(options));
  assert(r.won);assert.equal(r.floors.length,10);
}
// Every room, secret vault and chest must be reachable in ordinary play.
{
  const options={seed:2029,hz:60,explore:true};
  const r=run('campaign('+JSON.stringify(options)+')',()=>campaign(options));
  assert(r.won);
  assert(r.floors.reduce((n,f)=>n+f.rooms,0)>=100);
}
console.log('Play invariants · '+total.ticks+' random steps, '+total.saves+' save round trips, '+total.reloads+' reloads, 10 defeats, 3 campaigns, 1 full exploration');
