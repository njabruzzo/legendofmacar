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
    setItem(key,value){if(failure==='write'||failure==='second'&&writes.length===1)throw Error('quota');writes.push(key);data.set(key,value);}};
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
for(const occupied of [false,true]){
  const entries={[id]:'{"steps":1',[id+'.safe']:'{"steps":42',[checkpoint]:JSON.stringify(safe)};
  if(occupied)entries[id+'.safe.recovery']='older';
  const {api,data}=harness(entries);
  assert.match(api.resume(),/Recovered/);
  assert.equal(api.g.s.steps,42);
  assert.equal(api.preserveSave,occupied);
  for(const key of [id,id+'.safe']){
    api.store(key,api.g.s);
    assert.equal(data.get(occupied?key:key+'.recovery'),entries[key]);
    if(!occupied)assert.equal(JSON.parse(data.get(key)).steps,42);
  }
  if(occupied)assert.equal(data.get(id+'.safe.recovery'),'older');
}
{
  const entries={[id]:'bad primary',[id+'.safe']:'bad secondary',[checkpoint]:JSON.stringify(safe)};
  const {api,data}=harness(entries,'second');
  assert.match(api.resume(),/Autosave is paused/);
  for(const key of [id,id+'.safe']){
    api.store(key,api.g.s);
    assert.equal(data.get(key),entries[key]);
  }
  const again=harness(Object.fromEntries(data)).api;
  assert.match(again.resume(),/Autosave is paused/);
  assert.equal(again.g.s.steps,42);
}

// Salvage only malformed remains, after intact autosaves and checkpoints.
{
  const game=new Expedition(book,null,()=>.5);
  game.floor.lever=true;game.travel(2);
  const damaged=clone(game.s);
  damaged.steps=321;
  const slots=[null,{key:'skeleton',art:'skeleton',x:game.p.x,y:game.p.y,size:1.9,yaw:0}];
  for(const floor of [1,2])for(const key of [id,id+'.safe']){
    const other=3-floor;
    damaged.floors[floor].remains=floor===1?false:{length:2};
    damaged.floors[other].remains=slots;
    const raw=JSON.stringify(damaged,null,2);
    const {api,data}=harness({[key]:raw});
    assert.match(api.resume(),/Recovered your expedition/);
    assert.equal(api.g.s.steps,321,'recover the only usable expedition');
    assert.equal(api.g.s.n,2);
    assert.deepEqual(clone(api.g.s.floors[floor].remains),[]);
    assert.deepEqual(clone(api.g.s.floors[other].remains),slots,'keep original slot indices');
    assert.equal(data.get(key),raw,'selection leaves the original untouched');
    assert.equal(data.get(id+'.recovery'),raw,'archive the original bytes');
    api.store(id,api.g.s);
    assert.equal(JSON.parse(data.get(id)).steps,321);
    assert.equal(data.get(id+'.recovery'),raw);
  }
  const raw=JSON.stringify(damaged);
  const secondary=JSON.stringify({...damaged,steps:222});
  const entries={[id]:raw,[id+'.safe']:secondary};
  for(const key of [id+'.safe',checkpoint]){
    const {api}=harness({...entries,[key]:JSON.stringify(safe)});
    api.resume();
    assert.equal(api.g.s.steps,42,'intact backup takes precedence over repairs');
  }
  for(const failure of [null,'write','second']){
    const {api,data}=harness(entries,failure);
    api.resume();
    assert.equal(api.g.s.steps,321,'prefer the recoverable primary');
    assert.equal(api.preserveSave,!!failure);
    for(const key of [id,id+'.safe']){
      api.store(key,api.g.s);
      assert.equal(data.get(failure?key:key+'.recovery'),entries[key]);
    }
  }
  const invalid=JSON.stringify({...damaged,party:[null]});
  const {api,data}=harness({[id]:invalid,[id+'.safe']:secondary});
  api.resume();
  assert.equal(api.g.s.steps,222,'unrelated damage still disqualifies the primary');
  assert.equal(data.get(id+'.recovery'),invalid);
  assert.equal(data.get(id+'.safe.recovery'),secondary);
}
console.log('Storage recovery: invalid options, exact corrupt-save preservation, safe/checkpoint fallback, precedence and storage failures passed');
