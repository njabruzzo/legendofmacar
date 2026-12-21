'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
require('./Adventure.test');
const {Expedition}=require('./Underworld'),{gear}=require('./Adventure');
const book=require('../campaign/maps/campaign-levels.json');
const source=fs.readFileSync(require.resolve('./Play'),'utf8');
const section=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end));
const state=()=>new Expedition(book,null,()=>.5).s;
function boot(primary,backup,checkpoint=false,existingRecovery){
  const raw=JSON.stringify(primary),data=new Map([['save',raw]]);
  if(backup)data.set(checkpoint?'checkpoint':'save.safe',JSON.stringify(backup));
  if(existingRecovery)data.set('save.recovery',existingRecovery);
  const modal={open:false,innerHTML:'',showModal(){this.open=true;},querySelector(selector){
    if(selector.startsWith('#')&&!this.innerHTML.includes('id="'+selector.slice(1)+'"'))return null;
    return {focus(){},setAttribute(){}};
  }};
  const ctx={coarse:false,book,gear,Expedition,Chambers,kin:Chambers.kin,saveId:'save',checkpoint:'checkpoint',
    localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},
    document:{pointerLockElement:null},game:{},modal,$:()=>({}),release(){},
    button:(cmd,body)=>'<button>'+body+'</button>',badge:()=>'',pic:()=>'',line:()=>'',simple:()=>'',svg:()=>''};
  vm.createContext(ctx);
  vm.runInContext('let g,lastSafe,storageOK=true,panel="",relock=false,detail;'+
    section('  let preserveSave=','  const savedOptions=')+
    section('  function gazeNote(){','  function powers(){')+
    section('  function pack(){','  function keepsake(){')+
    section('  function show(kind,arg){','  function close(){')+
    ';globalThis.api={message:resume(),open(){show("pack")},save(){store(saveId,g.s)},get g(){return g},get panel(){return panel}};',ctx);
  // Run the real show/pack path: a thrown pack renderer used to leave a hidden
  // panel pausing simulation before showModal could run.
  assert.doesNotThrow(()=>ctx.api.open(),'Recovered inventory must open the actual pack');
  assert.equal(ctx.api.panel,'pack');assert.equal(modal.open,true);
  assert(modal.innerHTML.includes('Macar’s pack'));
  return {api:ctx.api,data,raw,modal};
}
const safe=state();safe.bag.gp=123;safe.steps=42;
safe.gear=['iron','mail','star_hammer','plate','iron'];safe.weapon='star_hammer';safe.armor='plate';
// Object.hasOwn alone coerces arrays to keys and accepts the wrong slot.
// A suit of plate must never supply a hammer bonus, or vice versa.
for(const [slot,id] of [['weapon','plate'],['armor','holy_hammer'],['weapon',['iron']],['armor',['mail']]]){
  const primary=state();
  primary.gear.push('plate','holy_hammer');
  primary[slot]=id;
  const {api,data,raw}=boot(primary,safe);
  assert.match(api.message,/Recovered your saved expedition/);
  assert.equal(data.get('save.recovery'),raw);
  assert.equal(api.g.s.weapon,safe.weapon);
  assert.equal(api.g.s.armor,safe.armor);
  assert.equal(api.g.bonus,1);
  assert.equal(api.g.ac(0),new Expedition(book).ac(0)+2);
}
for(const item of ['unknown_saved_item','constructor','__proto__',null,12,true,{},['iron']]){
  for(const checkpoint of [false,true]){
    const primary=state();primary.gear.push(item);
    const {api,data,raw}=boot(primary,safe,checkpoint);
    assert.match(api.message,/Recovered your saved expedition/);
    assert.equal(api.g.s.bag.gp,123);assert.equal(api.g.s.steps,42);
    assert.deepEqual(Array.from(api.g.s.gear),safe.gear);
    assert.equal(api.g.s.weapon,safe.weapon);assert.equal(api.g.s.armor,safe.armor);
    assert.equal(data.get('save.recovery'),raw,'Retain exact rejected primary bytes');
    assert.equal(data.get('save'),raw,'Loading alone must not overwrite primary');
    api.save();assert.equal(JSON.parse(data.get('save')).bag.gp,123);
  }
}
{
  const primary=state();primary.gear.push(null);
  const {api,data,raw}=boot(primary,safe,false,'older recovery');
  assert.match(api.message,/Autosave is paused/);api.save();
  assert.equal(data.get('save'),raw);assert.equal(data.get('save.recovery'),'older recovery');
}
{
  const primary=state();primary.gear.push('unknown_saved_item');
  const {api,data,raw}=boot(primary);
  assert.match(api.message,/original data has been retained/);
  assert.equal(data.get('save.recovery'),raw);
}
{
  const primary=state();primary.gear=[...Object.keys(gear),'iron','mail','iron'];primary.bag.gp=456;
  const {api,data,modal}=boot(primary,safe);
  assert.equal(api.message,'');assert.equal(api.g.s.bag.gp,456);
  assert.equal(api.g.s.weapon,primary.weapon);assert.equal(api.g.s.armor,primary.armor);
  assert.deepEqual(Array.from(api.g.s.gear),primary.gear,'Known inventory order and duplicates survive unchanged');
  for(const [name] of Object.values(gear))assert(modal.innerHTML.includes(name));
  assert(!data.has('save.recovery'));
}

// The floor VIII pickup is spent once the quest record contains the hammer.
// Losing only the pack entry must not leave the weapon unusable until the rite.
{
  const g=new Expedition(book,null,()=>.5);
  for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=g.rooms.find(r=>r.action==='hammer').ix;
  g.use();
  assert(g.s.found.includes('holy_hammer'));
  g.command('equip','iron');
  g.s.gear=g.s.gear.filter(id=>id!=='holy_hammer');
  const original=g.s.gear.slice(),xp=g.s.xp;
  const {api,modal,data}=boot(g.s,safe);
  assert.equal(api.g.s.weapon,'iron');
  assert.deepEqual(Array.from(api.g.s.gear),[...original,'holy_hammer']);
  assert(modal.innerHTML.includes('Holy Hammer'));
  api.save();
  const loaded=boot(JSON.parse(data.get('save')),safe).api.g;
  assert.equal(loaded.s.gear.filter(id=>id==='holy_hammer').length,1);
  loaded.command('equip','holy_hammer');
  assert.equal(loaded.s.weapon,'holy_hammer');
  assert.equal(loaded.s.xp,xp);
}
console.log('Inventory recovery: invalid IDs preserve rejected data and open recovered pack; valid IDs and duplicates retained');
