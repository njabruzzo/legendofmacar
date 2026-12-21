'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
require('./Adventure.test');
const {Expedition,bearing,angle}=require('./Underworld'),{gear}=require('./Adventure');
const book=require('../campaign/maps/campaign-levels.json');
const source=fs.readFileSync(require.resolve('./Play'),'utf8');
const part=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b));
const copy=value=>JSON.parse(JSON.stringify(value));
function harness(data=new Map()){
  const modal={open:false,innerHTML:'',close(){this.open=false;},showModal(){this.open=true;},querySelector:()=>null};
  const ctx={Expedition:class extends Expedition{constructor(b,s){super(b,s,()=>.5);}},book,gear,Chambers,kin:Chambers.kin,
    saveId:'save',checkpoint:'checkpoint',localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},modal,
    clearInput(){},release(){},notify(){},hud(){},audioStart(){},close(){},V:{render(){},adapt(){}},opts:{},opening:'',
    requestAnimationFrame(){},document:{hidden:false,pointerLockElement:null},game:{},inputs:()=>({}),soundscape(){},
    $:()=>({}),simple:(cmd,label)=>'<button>'+label+'</button>'};
  vm.createContext(ctx);
  // Exercise real storage, dispatch, frame and modal rendering. The event
  // prefix is the complete persistence path; audio/visual effects are omitted.
  vm.runInContext('let g,lastSafe,parryNotice=null,riposteTarget=null,storageOK=true,panel="",relock=false,detail,tickAt=0,autosave=0,lastHUD=0,nextCall=0,drip=0,lastStep=0,guideUntil=0;'+
    source.match(/^  const (?:line|roman|attr)=.*$/gm).join('\n')+
    part('  let preserveSave=','  const savedOptions=')+
    part('  function canDrinkFromPack(','  function keepsake(')+
    part('  function poisonRescue(','  function event(')+
    part('  function event(immediate=false){','    if(fx.foot')+'}'+
    part('  function dispatch(cmd,arg){','  function frame(now){')+
    part('  function frame(now){',"  document.addEventListener('click'")+
    part('  function show(kind,arg){','  function close(){')+
    // Supply the dialog snapshot that normally accompanies each command.
    `;globalThis.api={resume,event,frame,store,loadState,show,
      dispatch(cmd){
        panel={save:'menu',restore:'load',retry:'dead'}[cmd];
        detail=rawRead(checkpoint);
        dispatch(cmd);
      },
      get g(){return g},get safe(){return JSON.parse(lastSafe)}
    };`,ctx);
  const api=ctx.api;api.resume();
  return {api,data,modal,tick(input={}){api.g.tick(.02,input);api.event();}};
}
// Reach an ordinary encounter entirely through walking and combat ticks.
const original=harness();let checkpoint,preFight;
for(const ix of [0,1,4,3,7]){
  const target=original.api.g.world.areas[ix];let j=0;
  for(;j<2000&&Math.hypot(original.api.g.p.x-target.x,original.api.g.p.y-target.y)>1;j++){
    const g=original.api.g;g.face(angle(bearing(g.p,target)-g.p.yaw));original.tick({forward:1});
    if(g.s.combat&&!checkpoint){
      preFight=JSON.parse(original.data.get('save.safe'));
      original.api.dispatch('save');checkpoint=JSON.parse(original.data.get('checkpoint'));
    }
  }
  assert(j<2000,'The walk must actually reach each room');
}
assert(checkpoint?.combat);
for(let j=0;j<10000&&original.api.g.s.combat&&!original.api.g.s.dead;j++){
  const g=original.api.g,m=g.mobs.find(m=>m.mode==='chase');
  if(m){g.face(angle(bearing(g.p,m)-g.p.yaw));original.tick({attack:true,forward:Math.hypot(m.x-g.p.x,m.y-g.p.y)>1.3?1:0});}
  else original.tick();
}
assert(!original.api.g.s.dead&&!original.api.g.s.combat,'Win the encounter through ordinary melee');
original.api.frame(3000);
const future=copy(original.api.g.s);
assert(future.xp>checkpoint.xp);assert(future.floors[1].cleared.includes(7));
assert(!Object.hasOwn(JSON.parse(original.data.get('save')),'_retry'),'Peaceful autosaves omit retry history');
const legacy=copy(checkpoint);delete legacy._retry;
function die(h){
  // Deterministic legal attack rolls make standing still lethal after restore.
  h.api.g.rng=()=>.99;
  for(let j=0;j<20000&&!h.api.g.s.dead;j++)h.tick();
  assert(h.api.g.s.dead,'The restored encounter must kill Macar through real enemy ticks');
}
for(const old of [false,true])for(const reload of ['none','combat','dead','both']){
  const saved=old?legacy:checkpoint;
  let h=harness(new Map([['save',JSON.stringify(future)],['save.safe',JSON.stringify(future)],['checkpoint',JSON.stringify(saved)]]));
  h.api.dispatch('restore');
  assert(h.api.g.s.combat);assert.equal(h.api.g.s.xp,checkpoint.xp);
  assert(!Object.hasOwn(h.api.g.s,'_retry'),'Storage metadata never enters simulation');
  const expected=old?legacy:preFight;
  assert.deepEqual(copy(h.api.safe),expected,'Restore must not borrow the future safe state');
  if(reload==='combat'||reload==='both')h=harness(h.data);
  die(h);
  if(reload==='dead'||reload==='both')h=harness(h.data);
  h.api.show('dead');
  assert(h.modal.innerHTML.includes(old?'Retry checkpoint':'Retry from before the fight'));
  h.api.dispatch('retry');
  assert.deepEqual(copy(h.api.g.s),expected);
  assert.equal(h.data.get('checkpoint'),JSON.stringify(saved),'Restore/retry never rewrites the manual checkpoint');
  assert(!Object.hasOwn(JSON.parse(h.data.get('save'))._retry?.state||{},'_retry'));
}
assert.equal(checkpoint._retry.kind,'beforeFight');
assert.deepEqual(checkpoint._retry.state,preFight);
// Checkpoint fallback during startup recovery must select its own retry past.
for(const saved of [checkpoint,legacy]){
  const raw='{damaged',h=harness(new Map([['save',raw],['checkpoint',JSON.stringify(saved)]]));
  assert.equal(h.data.get('save.recovery'),raw);
  assert.equal(h.data.get('save'),raw,'Resume alone does not replace damaged bytes');
  assert.deepEqual(copy(h.api.safe),saved===legacy?legacy:preFight);
}
// Existing recovery and rejected primary remain protected even after restore,
// death and retry; checkpoint writes still carry the retry relationship.
{
  const h=harness(new Map([['save','damaged'],['save.recovery','older'],['checkpoint',JSON.stringify(legacy)]]));
  h.api.dispatch('restore');h.api.dispatch('save');die(h);h.api.dispatch('retry');
  assert.equal(h.data.get('save'),'damaged');assert.equal(h.data.get('save.recovery'),'older');
  assert.equal(JSON.parse(h.data.get('checkpoint'))._retry.kind,'checkpoint');
}
// A normal legacy combat primary retains the historical .safe compatibility.
{
  const h=harness(new Map([['save',JSON.stringify(legacy)],['save.safe',JSON.stringify(preFight)]]));
  assert.deepEqual(copy(h.api.safe),preFight);
}
// Optional metadata is validated separately from the main expedition. Invalid
// targets never replace the legacy checkpoint itself or poison the simulation.
for(const retry of [null,12,{kind:'other',state:preFight},{kind:'beforeFight',state:legacy},
  {kind:'checkpoint',state:{...preFight,dead:true}},{kind:'beforeFight',state:{...preFight,won:true}},
  {kind:'checkpoint',state:{...preFight,party:[{...preFight.party[0],hp:0},...preFight.party.slice(1)]}},
  {kind:'checkpoint',state:{}}]){
  const saved={...copy(legacy),_retry:retry};
  const h=harness(new Map([['save',JSON.stringify(future)],['checkpoint',JSON.stringify(saved)]]));
  h.api.dispatch('restore');assert.deepEqual(copy(h.api.safe),legacy);assert(!Object.hasOwn(h.api.g.s,'_retry'));
}
{
  const nested=copy(checkpoint);nested._retry.state._retry={kind:'checkpoint',state:legacy};
  const h=harness(new Map([['checkpoint',JSON.stringify(nested)]]));
  for(let j=0;j<3;j++){h.api.dispatch('save');h.api.dispatch('restore');}
  const saved=JSON.parse(h.data.get('checkpoint'));
  assert(!Object.hasOwn(saved._retry.state,'_retry'),'Repeated checkpoint saves cannot nest history');
  assert.deepEqual(saved._retry.state,preFight);
}
// Restoring a peaceful checkpoint resets legacy fallback labeling and the
// next encounter acquires a fresh, pre-fight retry snapshot.
{
  const h=harness(new Map([['checkpoint',JSON.stringify(legacy)]]));
  h.data.set('checkpoint',JSON.stringify(preFight));h.api.dispatch('restore');
  assert.deepEqual(copy(h.api.safe),preFight);
  h.api.g.alert(7);h.api.event();h.api.dispatch('save');
  assert.equal(JSON.parse(h.data.get('checkpoint'))._retry.kind,'beforeFight');
}
console.log('Checkpoint retry: real walk/fight A→victory B→restore/death/retry, live/dead reload, legacy labels, recovery and atomic metadata passed');
