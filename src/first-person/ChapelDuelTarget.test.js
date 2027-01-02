'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'Underworld.js'),'utf8');
const start=source.indexOf('    receive(m,ranged=false'),end=source.indexOf('    // Fan out around Macar',start);
assert.ok(start>=0&&end>start);
const receive=new Function('beforeExpiry','countdown','guardBreakDuration','kin','rising','venomous',
  'return ({'+source.slice(start,end).trim()+'}).receive;')(
  (a,b)=>a<b,(a,b)=>Math.max(0,a-b),.7,[{name:'Macar'},{name:'Pordum',key:'pordum'}],()=>false,()=>false);
function trial({marked,attack,guard,evade,shield,parry,roll,rng,scout,ally,ranged}){
  const foe={chapelDuel:marked,key:'fangedSkeleton',name:'Skeleton',attack,damage:'1d8'};
  const hp=[40,40],damage=[];
  const timers={evade,shield,parry,guardFrom:0,dt:.02};
  const g={timers,s:{n:1,focus:0,scout,party:hp.map(hp=>({hp,up:true}))},p:{yaw:0,stamina:100},
    fx:{},company:ally?[{ally:1}]:[],revivals:{},inGaze:()=>false,guarding:guard,
    guardsAgainst:()=>guard,canRiposte:()=>false,roll:n=>n===20?roll:1,rng:()=>rng,
    spend:()=>true,guardCost:()=>10,ac:()=>1,dice:()=>8,
    wound:(i,amount)=>{damage.push([i,amount]);g.s.party[i].hp-=amount;},note:()=>{}};
  const outcome=receive.call(g,foe,ranged,foe,.01,timers);
  return {outcome,damage,stamina:g.p.stamina};
}
let checks=0;
for(const marked of [true,false])
for(const attack of ['Sweep','Slam'])
for(const roll of [1,12,20])
for(const rng of [0,.379,.38,.99])
for(const scout of [0,1])
for(const ally of [true,false]){
  const base={marked,attack,roll,rng,scout,ally,guard:false,evade:0,shield:0,parry:0,ranged:false};
  const hit=trial(base);
  const recipient=(!marked&&scout&&ally&&rng<.38)?1:0;
  const damage=marked?(attack==='Slam'?12:8):8;
  assert.deepEqual(hit.damage,marked||roll!==1?[[recipient,damage]]:[],JSON.stringify(base));
  assert.equal(hit.outcome,marked||roll!==1?'hit':'miss');
  const dodged=trial({...base,evade:.2});
  assert.equal(dodged.outcome,marked&&attack==='Sweep'?'hit':'dodge');
  assert.deepEqual(dodged.damage,marked&&attack==='Sweep'?[[0,8]]:[]);
  const ward=trial({...base,shield:.2});
  assert.equal(ward.outcome,'ward');
  assert.deepEqual(ward.damage,[]);
  const parried=trial({...base,guard:true,parry:.2});
  if(marked&&attack==='Slam'){
    assert.equal(parried.outcome,'hit');
    assert.deepEqual(parried.damage,[[0,12]]);
  }else{
    assert.equal(parried.outcome,'parry');
    assert.deepEqual(parried.damage,[]);
  }
  checks+=8;
}
console.log('Chapel target attribution: '+checks+' assertions passed');
