'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
require('./Adventure.test');
const {Expedition}=require('./Underworld'),{gear}=require('./Adventure');
const book=require('../campaign/maps/campaign-levels.json');
const source=fs.readFileSync(require.resolve('./Play'),'utf8');
const segment=source.slice(source.indexOf('  let preserveSave='),source.indexOf('  const savedOptions='));
function resume(talents,checkpoint=false,level=12){
  const state=new Expedition(book,null,()=>.5).s;
  state.talents=talents;state.bag.gp=456;state.steps=42;state.lv=level;
  const safe=new Expedition(book,null,()=>.5).s;safe.bag.gp=123;
  const data=new Map(checkpoint?[['checkpoint',JSON.stringify(state)]]:
    [['save',JSON.stringify(state)],['save.safe',JSON.stringify(safe)]]);
  const ctx={book,gear,Expedition,Chambers,kin:Chambers.kin,saveId:'save',checkpoint:'checkpoint',
    localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}};
  vm.createContext(ctx);
  vm.runInContext('let g,lastSafe,storageOK=true;'+segment+';globalThis.result={message:resume(),g};',ctx);
  assert.equal(ctx.result.message,checkpoint?'Recovered your saved expedition from a backup.':'');
  assert.equal(ctx.result.g.s.bag.gp,456,'Preserve primary/checkpoint progress instead of rolling back');
  assert.equal(ctx.result.g.s.steps,42);
  return ctx.result.g;
}
const cases=[undefined,null,true,12,'broken',[],{}, {might:2,lore:1},
  {might:null,vigor:'2',lore:false}, {might:NaN,vigor:Infinity,lore:-Infinity},
  {might:-4,vigor:8,lore:1.9}, {might:2,vigor:1,lore:3,unknown:'bad'}];
for(const talents of cases)for(const checkpoint of [false,true]){
  const g=resume(talents,checkpoint);
  g.tick(.02);
  assert(Number.isFinite(g.p.stamina),'Recovered vigor must not poison stamina on first tick');
  assert.deepEqual(Object.keys(g.s.talents),['might','vigor','lore']);
  assert(Object.values(g.s.talents).every(n=>Number.isInteger(n)&&n>=0&&n<=3));
  assert(Number.isFinite(g.bonus));assert(Number.isFinite(g.points));
  assert(g.canDodge);g.dodge();assert(g.timers.evade>0);assert(Number.isFinite(g.p.stamina));
  g.timers.evade=0;g.mobs=[];g.spawn(0,['orc'],false);g.s.scout=0;
  const m=g.mobs[0];Object.assign(m,{x:g.p.x,y:g.p.y-1.8,cd:100,hp:100,max:100});
  g.roll=sides=>sides===20?20:1;
  g.strike();g.meleeStep(.2);
  assert(Number.isFinite(m.hp)&&m.hp<100,'Recovered might must permit finite melee damage');
}
for(let might=0;might<=3;might++)for(let vigor=0;vigor<=3;vigor++)for(let lore=0;lore<=3;lore++){
  const talents={might,vigor,lore},g=resume(talents);
  assert.deepEqual(g.s.talents,talents,'Every valid rank combination survives unchanged');
}
assert.deepEqual(resume({might:2,lore:1}).s.talents,{might:2,vigor:0,lore:1});
assert.deepEqual(resume({might:-4,vigor:8,lore:1.9}).s.talents,{might:0,vigor:3,lore:1});
// Nonfinite values become null in JSON, but direct reloads must also be safe.
{
  const g=new Expedition(book);g.s.talents={might:NaN,vigor:Infinity,lore:-Infinity};
  g.reload();assert.deepEqual(g.s.talents,{might:0,vigor:0,lore:0});
}

for(const checkpoint of [false,true]){
  const trained=resume({might:1,vigor:3,lore:2},checkpoint,10);
  const restored=resume({might:'1',vigor:'3',lore:'2'},checkpoint,10);
  assert.deepEqual(restored.s.talents,trained.s.talents);
  assert.equal(trained.points,1);
  assert.equal(restored.points,trained.points);
  const max=restored.s.party[0].max;
  restored.train('vigor');
  assert.equal(restored.s.party[0].max,max,'Maximum vigor cannot award health twice');
  assert.deepEqual(resume({might:'4',vigor:'2.5',lore:'1e0'},checkpoint).s.talents,
    {might:0,vigor:0,lore:0});
}
console.log('Talent recovery: actual primary/checkpoint resume, finite stamina/damage, dodge, legacy migration and 64 valid combinations passed');
