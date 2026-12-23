'use strict';
const assert=require('node:assert/strict');
require('../campaign/CampaignTable');
require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');
global.Chambers=require('./Chambers');
const book=require('../campaign/maps/campaign-levels.json');
const {Game}=require('./Adventure');
function expedition(seed){
  return new Game(book,null,()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296));
}
function route(g,to){
  const q=[[g.s.ix]],seen=new Set([g.s.ix]);
  for(const path of q){
    const end=path[path.length-1];
    if(end===to)return path.slice(1);
    for(const ix of g.rooms[end].exits)if(ix>=0&&!seen.has(ix)){
      seen.add(ix);q.push([...path,ix]);
    }
  }
  throw Error('Unreachable '+to+' on '+g.s.n);
}
function resolveBattle(g){
  let rounds=0;
  while(g.s.combat&&!g.s.dead){
    if(++rounds>90)throw Error('Stalled fight');
    const p=g.s.party[0];
    if(p.hp<p.max*.45&&g.s.bag.potion)g.act('potion');
    else if(g.s.focus)g.act('power',0);
    else g.act('attack');
  }
  assert(!g.s.dead,'Lost fight in '+g.s.n+' '+g.room.name);
}
function walk(g,to){
  for(const next of route(g,to)){
    if(g.hostile(g.rooms[next]))g.act('camp');
    g.act('turn',g.room.exits.indexOf(next)-g.s.dir);
    g.act('step',0);
    assert.equal(g.s.ix,next);
    resolveBattle(g);
  }
  if(g.s.look!=null)g.act('turn',g.s.look-g.s.dir);
}
function descend(g,byLift){
  const n=g.s.n;
  // The first-floor stairs share the Ruby Door's lever gate.
  if(byLift||(n===1&&!g.stair)){
    walk(g,g.rooms.find(r=>r.action==='door').ix);
    if(!g.floor.guard){
      g.act('camp');g.act('use');
      assert.equal(g.enemies.length,n===1?6:1);
      resolveBattle(g);
      assert(g.floor.guard);assert(!g.floor.lever);
      g.act('use');assert(g.floor.lever);
    }
  }
  if(!byLift)walk(g,g.rooms.find(r=>r.action==='stair').ix);
  g.act('use');assert.equal(g.fx.travel,n+1);g.act('travel',g.fx.travel);
  assert.equal(g.s.n,n+1);
}
function campaign(seed,byLift=n=>n%2===1,ringChoice=null){
  let g=expedition(seed);
  let total=0;
  const rescue=[1,4,2,3];
  for(let n=1;n<=10;n++){
    assert.equal(n,g.s.n);
    if(n===1){
      for(const ix of rescue){walk(g,ix);g.act('use');}
      assert.equal(g.allies,4);
      if(ringChoice)assert(g.chooseRing(ringChoice),'Ring choice available after recruitment');
    }
    for(const r of g.rooms){
      walk(g,r.ix);
      assert.equal(g.s.ix,r.ix);total++;
      for(const key of r.foes)assert(g.monster(key).art);
      g.act('search');
      if(g.active()==='crown'){g.act('crown','wear');}
      if(['toy','chest','tooth','hammer','anvil','pixie','bronze','ore','eggs'].includes(g.active())){
        g.act('use');
        if(r.action==='crown')assert(!g.active(),'Can collect a tooth twice');
      }
    }
    assert.equal(g.floor.visited.length,g.rooms.length);
    if(n>1)assert(g.floor.boss);
    if(n<10)descend(g,byLift(n));
    g=new Game(book,JSON.parse(JSON.stringify(g.s)),g.rng);
    if(ringChoice)assert.equal(g.s.flags.ring,ringChoice,'Ring choice persists across floors');
  }
  assert.equal(total,137);
  assert.equal(g.teeth,7);
  assert(g.s.found.includes('holy_hammer')&&g.s.found.includes('holy_anvil'));
  walk(g,g.rooms.find(r=>r.action==='ritual').ix);
  g.act('use');assert.equal(g.active(),'smash');
  const xp=g.s.xp;
  for(let i=0;i<7;i++){assert(!g.s.won);g.act('use');}
  assert(g.s.won);g.act('use');
  assert.equal(g.s.smashes,7);assert.equal(g.s.xp,xp+global.L10.RITUAL.xpOnce);
  assert.equal(g.s.lv,10);
  return g;
}
function approachChecks(){
  const invalid=expedition(29);
  for(const room of [null,undefined,{}, {foes:null},{foes:'wolf'},{foes:[]},
    {foes:['constructor']},{foes:['__proto__']},{foes:['toString']},{foes:['not-a-foe']},
    {foes:['wolf',null]},{foes:['wolf',{}]},{foes:['wolf',42]},
    {foes:['wolf',undefined]},{foes:['wolf',,'wolf']},{foes:['wolf','constructor']},
    {foes:['wolf','not-a-foe']}]) {
    assert.equal(invalid.checkFor(room),null,'Invalid room must not offer an approach or throw');
  }
  invalid.s.n=2;
  assert.equal(typeof invalid.data.boss.key,'string');
  assert.equal(invalid.checkFor({foes:['goblin',invalid.data.boss.key]}),null,'Boss rooms do not offer approaches');
  assert.equal(invalid.checkFor({foes:['goblin','goblin']}).name,'Bluff the sentry','Valid repeated foes retain approaches');
  for(let n=1;n<=10;n++){
    invalid.s.n=n;
    for(const room of invalid.rooms){
      for(const key of room.foes)assert(Object.hasOwn(global.Chambers.art,key),'Authored foe must have a known art key');
    }
  }
  const wolf=expedition(29).checkFor({foes:['wolf']});
  assert.equal(wolf.name,'Calm the pack');
  assert.equal(wolf.ability,'Wisdom');assert.equal(wolf.dc,13);
  assert.match(wolf.text,/\bweapon lowered\b/i);assert.doesNotMatch(wolf.text,/\b(torch|maul)\b/i);
  // A terminal expedition or malformed destination cannot advertise an approach.
  const eligible=expedition(29);
  const room={ix:7,foes:['goblin']};
  Object.defineProperty(eligible,'next',{configurable:true,value:room});
  eligible.active=()=>null;
  assert.equal(eligible.approach().name,'Bluff the sentry');
  for(const flag of ['dead','won']){
    eligible.s[flag]=true;
    assert.equal(eligible.approach(),null,'Terminal expedition must not offer an approach');
    eligible.s[flag]=false;
  }
  for(const foes of [null,undefined,'goblin',{},[]]){
    Object.defineProperty(eligible,'next',{configurable:true,value:{ix:7,foes}});
    assert.equal(eligible.approach(),null,'Malformed destination must not offer an approach');
  }
  for(const ix of [undefined,null,-1,1.5,'7',NaN,Infinity,eligible.rooms.length]){
    Object.defineProperty(eligible,'next',{configurable:true,value:{ix,foes:['goblin']}});
    assert.equal(eligible.approach(),null,'Invalid destination index must not offer an approach');
  }
  Object.defineProperty(eligible,'next',{configurable:true,get(){throw new Error('Terminal state must not resolve destination');}});
  eligible.s.dead=true;
  assert.equal(eligible.approach(),null);
  eligible.s.dead=false;eligible.s.won=true;
  assert.equal(eligible.approach(),null);
  for(const pass of [true,false]){
    const g=expedition(29);
    g.act('use');g.act('use');
    walk(g,3);g.act('use');g.act('turn',-g.s.dir);
    assert.equal(g.approach().name,'Bluff the sentry');
    g.rng=()=>pass?.99:0;
    g.act('check');
    assert.equal(g.s.ix,7);
    assert.equal(g.s.kills,0);
    if(pass){
      assert.equal(g.s.combat,null);
      assert(g.floor.cleared.includes(7));
    }else{
      assert.equal(g.s.combat.initiative,0);
      g.act('flee');assert(!g.approach());
    }
  }
}
function savedRecruitment(){
  const g=expedition(44);
  g.act('use');
  const saved=JSON.parse(JSON.stringify(g.s));
  // Stale room bookkeeping says the wrong brother was awakened.
  saved.floors[1].looted=[2];
  const resumed=new Game(book,saved,g.rng);
  assert.equal(resumed.active(resumed.rooms[1]),null,'Pordum already joined');
  assert.equal(resumed.active(resumed.rooms[2]),'fendur','Fendur must remain recruitable');
  resumed.use({act:'fendur',origin:2});
  assert.equal(resumed.allies,2);
  assert.equal(resumed.active(resumed.rooms[2]),null);
  assert.equal(resumed.floor.looted.filter(ix=>ix===2).length,1);
}
function run(){
  savedRecruitment();
  approachChecks();
  const g=expedition(44);
  g.act('craft','healing_potion');assert.equal(g.s.bag.potion,4);
  g.act('craft','healing_potion');assert.equal(g.s.bag.potion,4);
  g.act('use');assert.equal(g.allies,1);
  g.act('turn',1);assert.equal(g.next.id,'toy');
  g.act('route',4);assert.equal(g.s.ix,4);g.act('use');assert.equal(g.allies,2);
  g.act('route',12);g.act('use');assert(g.s.combat);
  g.act('target',2);const chosen=g.target;g.act('attack');assert(chosen.hp<=chosen.max);
  g.act('flee');assert(!g.s.combat);assert.equal(g.active(),'door');
  descend(g,true);assert.equal(g.s.altar.length,1);
  descend(g,true);assert(!g.s.floors[2].boss);assert.equal(g.s.altar.length,2);
  g.act('turn',2);assert.equal(g.active(),'return');g.act('travel',2);
  assert.equal(g.s.n,2);assert(g.floor.lever);
  const complete=campaign(2);
  console.log('Book I · 137 rooms, '+complete.s.kills+' kills, 10 floors, both exits, 7 teeth, 1 victory');
  const lifts=campaign(2,()=>true,'kin');
  const stairs=campaign(2,()=>false,'macar');
  assert(lifts.s.won&&stairs.s.won,'Both complete exit routes reach victory');
  assert.equal(lifts.s.flags.ring,'kin');assert.equal(stairs.s.flags.ring,'macar');
  console.log('Both full exit routes and ring choices survive all ten floors and reach victory');
}
if(require.main===module)run();
module.exports={expedition,walk,resolveBattle,campaign,descend};
