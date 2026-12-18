'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
require('../campaign/CampaignTable');require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');global.Chambers=require('./Chambers');
const book=require('../campaign/maps/campaign-levels.json');
const {gear}=require('./Adventure'),{Expedition}=require('./Underworld');
const source=fs.readFileSync(require.resolve('./Play'),'utf8');
const segment=source.slice(source.indexOf('  let preserveSave='),source.indexOf('  let air,pan'));
const id='legendofmacar.underworld.book1.v2',checkpoint=id+'.checkpoint',tools=id+'.options';
const clone=value=>JSON.parse(JSON.stringify(value));
const state=()=>new Expedition(book,null,()=>.5).s;
const safe=state();safe.bag.gp=123;safe.steps=42;
function harness(entries={},failure){
  const data=new Map(Object.entries(entries)),writes=[];
  const localStorage={getItem(key){if(failure==='read')throw Error('denied');return data.get(key)??null;},
    setItem(key,value){if(failure==='write')throw Error('quota');writes.push(key);data.set(key,value);}};
  const ctx={book,gear,Expedition,Chambers,kin:Chambers.kin,localStorage,saveId:id,checkpoint,tools,
    matchMedia:()=>({matches:true})};
  vm.createContext(ctx);
  vm.runInContext('let g,lastSafe,storageOK=true;\n'+segment+ '\n'+
    'globalThis.api={resume,read,store,valid,loadState,get opts(){return opts},get g(){return g},get lastSafe(){return lastSafe},get storageOK(){return storageOK},get preserveSave(){return preserveSave}};',ctx);
  return {api:ctx.api,data,writes};
}
// Persisted primitive/array preferences previously threw before boot's catch.
for(const value of [true,12,'broken',[],null]){
  const {api}=harness({[tools]:JSON.stringify(value)});
  assert.equal(api.opts.sound,true);assert.equal(api.opts.quiet,true);
  assert.equal(api.opts.levels.music,72);assert(api.resume()=== '');assert(api.g);
}
{
  const {api}=harness({[tools]:JSON.stringify({sound:false,quiet:false,levels:{music:200,ambience:-3,effects:'loud'}})});
  assert.equal(api.opts.sound,false);assert.equal(api.opts.quiet,false);
  assert.equal(api.opts.levels.music,100);assert.equal(api.opts.levels.ambience,0);assert.equal(api.opts.levels.effects,85);
}
const primary=state();primary.bag.gp=456;
{
  const {api,data,writes}=harness({[id]:JSON.stringify(primary),[id+'.safe']:JSON.stringify(safe),[checkpoint]:JSON.stringify(safe)});
  assert.equal(api.resume(),'');assert.equal(api.g.s.bag.gp,456,'valid primary wins');
  assert.equal(data.has(id+'.recovery'),false);assert.equal(writes.length,0,'loading does not write progress');
}
for(const broken of ['{bad json',JSON.stringify({...primary,party:[null,null,null,null,null]}),
  JSON.stringify({...primary,floors:{1:{}}}),JSON.stringify({...primary,floors:{1:{...primary.floors[1],remains:{}}}})]){
  const {api,data}=harness({[id]:broken,[id+'.safe']:JSON.stringify(safe)});
  assert.match(api.resume(),/Recovered/);assert.equal(api.g.s.bag.gp,123);assert.equal(api.g.s.steps,42);
  assert.equal(data.get(id+'.recovery'),broken,'exact rejected data retained before autosave');
  assert.equal(data.get(id),broken,'recovery selection does not overwrite original');
  api.store(id,api.g.s);assert.equal(JSON.parse(data.get(id)).bag.gp,123);
  assert.equal(api.storageOK,true,'malformed JSON is not a storage-permission failure');
}
{
  const {api}=harness({[id]:'bad',[id+'.safe']:'null',[checkpoint]:JSON.stringify(safe)});
  assert.match(api.resume(),/Recovered/);assert.equal(api.g.s.steps,42,'manual checkpoint is last recovery source');
}
for(const failure of ['write',null]){
  const entries={[id]:'bad',[id+'.safe']:JSON.stringify(safe)};
  if(!failure)entries[id+'.recovery']='older rejected data';
  const {api,data}=harness(entries,failure);
  assert.match(api.resume(),/Autosave is paused/);assert.equal(api.g.s.bag.gp,123);
  api.store(id,api.g.s);assert.equal(data.get(id),'bad','never overwrite without preserving rejected data');
  if(!failure)assert.equal(data.get(id+'.recovery'),'older rejected data');
}
{
  const {api,data}=harness({[id]:'bad'});
  assert.match(api.resume(),/original data has been retained/);assert(api.g);
  assert.equal(data.get(id+'.recovery'),'bad');
}
{
  const {api}=harness({},'read');assert.doesNotThrow(()=>api.resume());assert.equal(api.storageOK,false);assert(api.g);
}
{
  const old=clone(safe);delete old.talents;delete old.eye;delete old.floors[1].remains;
  const {api}=harness({[id]:JSON.stringify(old)});assert.equal(api.resume(),'');assert.equal(api.g.s.steps,42);
}
// An interrupted write may leave a rejected safe slot as the only autosave.
for(const existing of [false,true])for(const manual of [false,true]){
  const rejected='{"version":1,"bag":{"gp":217},';
  const entries={[id+'.safe']:rejected};
  if(existing)entries[id+'.recovery']='prior recovery';
  if(manual)entries[checkpoint]=JSON.stringify(safe);
  const {api,data}=harness(entries);
  const message=api.resume();
  if(manual)assert.equal(api.g.s.steps,42);
  api.store(id,api.g.s);
  api.store(id+'.safe',api.g.s);
  if(existing){
    assert.match(message,/Autosave is paused/);
    assert.equal(data.has(id),false);
    assert.equal(data.get(id+'.safe'),rejected);
    assert.equal(data.get(id+'.recovery'),'prior recovery');
  }else{
    assert.equal(data.get(id+'.recovery'),rejected);
    assert.equal(JSON.parse(data.get(id)).steps,api.g.s.steps);
  }
}
console.log('Storage recovery: invalid options, exact corrupt-save preservation, safe/checkpoint fallback, precedence and storage failures passed');
