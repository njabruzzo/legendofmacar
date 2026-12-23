'use strict';
/**
 * Systematic damaged-save checks for the first-person edition.
 *
 * Takes saves from real play, replaces one field at a time with values that a
 * partial write, an older build or a serialized NaN can leave behind, then
 * loads and plays the result under the PlaySim auditor.
 *
 * probe() is fast and works on the simulation alone. The page rejects some
 * damage before the engine sees it, so confirm() boots the real Play.js loader
 * with the same save. Only a confirmed failure can reach a player.
 */
const {Auditor,badNumber,descend,frame,fresh,fuzz,random,restore,saved}=require('./PlaySim');
const boot=require('../first-person/PlayHarness');
const copy=value=>JSON.parse(JSON.stringify(value));
const id='legendofmacar.underworld.book1.v2';

// undefined removes the field.
const damages=[undefined,null,false,true,-1,0,.5,1e9,'','bad',[],{}];
const kind=value=>value===undefined?'missing':JSON.stringify(value);

function put(state,path,value){
  const out=copy(state);
  let at=out;
  for(const key of path.slice(0,-1))at=at[key];
  if(value===undefined&&!Array.isArray(at))delete at[path.at(-1)];
  else at[path.at(-1)]=value===undefined?null:copy(value);
  return out;
}
// Every container and leaf. Long lists repeat one shape, so two entries do.
function paths(value,at=[],out=[]){
  if(at.length)out.push(at);
  if(value&&typeof value==='object'){
    const keys=Object.keys(value);
    // Floors share one shape. Damage the first and the one being played.
    const floors=at.length===1&&at[0]==='floors'?[keys[0],keys.at(-1)]:keys;
    for(const key of Array.isArray(value)?keys.slice(0,2):new Set(floors))paths(value[key],[...at,Array.isArray(value)?+key:key],out);
  }
  return out;
}

/** Saves covering a new game, a deep floor and a live fight. */
function corpus(){
  const start=fresh(11);
  const deep=descend(fresh(12),5);
  for(const a of deep.s.party)a.up=true;
  const quiet=restore(saved(deep),random(3));
  const fight=restore(saved(deep),random(4));
  const boss=fight.data.boss?.key,den=Object.entries(fight.floor.foes).filter(([,list])=>!list.some(m=>m.key===boss)).sort((a,b)=>b[1].length-a[1].length)[0];
  const area=fight.world.areas[den[0]];
  Object.assign(fight.p,{x:area.x,y:area.y});fight.s.ix=area.ix;fight.refresh();
  for(let i=0;i<600&&!(fight.s.combat&&i>40);i++)frame(fight,1000/60,{});
  if(!fight.s.combat)throw Error('Corpus fight did not start');
  const out={start:saved(start),deep:saved(quiet),fight:saved(fight)};
  // Written only once a brazier is spent, so older saves have no map either.
  out.deep.floors[5].spentBraziers={0:true,1:false};
  // Two unusual values identify the expedition after a load.
  for(const s of Object.values(out)){s.steps=7771;s.bag.gp=3137;}
  return out;
}

// Move, look, use every ordinary command and leave through an exit.
const commands=[['use'],['attack'],['power',0],['potion'],['ale'],['search'],['check'],['lock'],['rally'],['scout',1],['pin',1],['train','might'],['dodge'],['camp']];
function play(g){
  const audit=new Auditor(g);
  for(const [name,arg] of commands){
    g.command(name,arg);
    frame(g,150,{forward:1,turn:.3},()=>audit.step(g));
    if(g.s.dead)break;
  }
  g.nearby();g.incoming();g.guidance();g.approach();
  return audit;
}
const headline=error=>String(error.message).split(' · ')[0].split('\n')[0];

/** Returns null when healthy, or {stage,message}. A refused load is not a fault. */
function probe(state){
  let g;
  try{g=restore(state,random(5));}catch(error){return {stage:'load',message:headline(error)};}
  try{play(g).deep(g);}catch(error){return {stage:'play',message:headline(error),stack:error.stack};}
  return null;
}

// A missing hit flash becomes NaN until the next hit. Every reader uses
// (flash||0) or a truth test, so it draws as no flash and never spreads.
const harmless=/\.flash = NaN$/;
/** dead=true beside positive health loads as written. Only editing makes it. */
const contradictory=(path,value)=>path.join('.')==='dead'&&value===true;

/**
 * Boot the real page with this save as its only slot, then play on.
 * Returns {kept,fault}: kept is false when the page refused the slot and
 * started over, which costs a player the campaign unless a backup exists.
 */
async function confirm(state){
  const raw=JSON.stringify(state),slots={[id]:raw};
  let page,g,kept=false;
  const fail=(stage,error)=>({kept,fault:{stage,message:headline(error),stack:error.stack}});
  try{page=await boot({localStorage:{getItem:key=>slots[key]??null,setItem:(key,value)=>{slots[key]=String(value);}}});}
  catch(error){return fail('boot',error);}
  g=page.game;
  kept=g.s.steps===7771||g.s.bag.gp===3137;
  try{
    const audit=new Auditor(g);
    const finite=()=>{const bad=badNumber(g.s,'s');if(bad&&!harmless.test(bad))throw Error('Live state has '+bad);};
    audit.step(g);
    for(let i=0;i<6;i++){page.frame(50);audit.step(g);}
    finite();
    for(const [name,arg] of commands){
      g.command(name,arg);
      for(let i=0;i<2;i++)page.frame(50);
      audit.step(g);
      if(g.s.dead)break;
    }
    finite();
    page.listeners.pagehide?.({persisted:false});
    JSON.parse(slots[id]);
    // A refused campaign must survive the replacement's first autosave.
    if(!kept&&!Object.values(slots).includes(raw))throw Error('The refused save was destroyed');
  }catch(error){return fail('play',error);}
  return {kept,fault:null};
}


/**
 * Yield every (or every nth) damaged save. shallow sets a separate stride for
 * the top three levels, where one bad container can break a whole system.
 */
function* cases({every=1,offset=0,shallow=every}={}){
  let i=0,j=0;
  for(const [name,state] of Object.entries(corpus()))for(const path of paths(state))for(const value of damages){
    if(contradictory(path,value)||(path.length<=3?j++%shallow:i++%every)!==offset)continue;
    yield {label:name+':'+path.join('.')+' = '+kind(value),path,value,state:put(state,path,value)};
  }
}

module.exports={cases,confirm,copy,corpus,damages,kind,paths,probe,put};
