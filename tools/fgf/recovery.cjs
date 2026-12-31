'use strict';
// Sample the live actor dispatch, including how it converts recovery to motion.
const assert=require('node:assert/strict'),path=require('node:path');
const [root,option]=process.argv.slice(2);
assert(root&&(!option||option==='--check'),'Usage: node tools/fgf/recovery.cjs DUEL_CHECKOUT [--check]');
const base=path.resolve(root,'src/first-person');
require(path.join(base,'Adventure.test'));
const {Expedition,dist}=require(path.join(base,'Underworld'));
const book=require(path.resolve(root,'src/campaign/maps/campaign-levels.json'));
const {source,compileRig}=require(path.join(base,'FighterFixture'));
const start=source.indexOf('const rigged=');
const end=source.indexOf('if(m.wind&&!m.casting)card',start);
assert(start>=0&&end>start,'Review actor dispatch boundaries in View.js');
const draw=compileRig('g','p','style','renderer','quiet','quad','pose',`
  const t=g.time,source={floorAt:()=>0},visible=()=>true,animal=()=>false,
    miniature=()=>false,shadow=()=>{},swingArc=()=>{},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
`+source.slice(start,end)+'}');

function measure(g,m,style,soft,quiet){
  const caps=[];
  let height=-Infinity,radius=0,sprite=null;
  function quad(key,a,b,c,d){
    for(const [x,y,z] of [a,b,c,d]){
      radius=Math.max(radius,Math.hypot(x-m.x,y-m.y));
      height=Math.max(height,z);
    }
    if(key==='iron'&&a===d)caps.push(a);
  }
  function pose(actor,z,lean,stretch,width,shift){
    assert.equal(actor,m);
    sprite={lean,stretch,width,travel:Math.hypot(shift.x,shift.y)};
  }
  draw(g,g.p,style,{soft},quiet,quad,pose);
  if(style==='Painted'){
    assert(sprite&&Object.values(sprite).every(Number.isFinite),'Missing or invalid painted transform');
    return {...sprite,flag:sprite.stretch<=0||sprite.width<=0||sprite.travel>m.size};
  }
  assert(!sprite&&caps.length>=2&&Number.isFinite(radius+height),'Missing or invalid rig');
  const [hilt,tip]=caps;
  const blade=Math.hypot(...tip.map((v,i)=>v-hilt[i]));
  assert(Math.abs(blade-.43*.88*m.size)<1e-6,'Review blade cap binding');
  return {radius,height,tipZ:tip[2],flag:radius>1.6*m.size||height>1.6*m.size};
}

// Use model commitments for repeatable geometry samples, never as evidence of readability.
function sample(seed){
  let state=seed;
  const g=new Expedition(book,null,()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296));
  const m=g.mobs.find(a=>a.key==='fangedSkeleton');
  g.s.ix=m.ix;
  g.mobs=[m];
  Object.assign(g.p,{x:m.x,y:m.y+1.8,yaw:0});
  assert(g.startChapelDuel(m));
  g.locked=m;
  const moves=[],rows=[];
  let respond=Infinity,opened=null;
  for(let ms=0;ms<30000&&!g.s.dead;ms+=20){
    if(ms===respond&&m.attack==='Slam')g.dodge(1,0);
    const wasWinding=!!m.wind;
    g.tick(.02,{block:ms>=respond&&m.attack==='Sweep'&&!!m.wind,
      forward:dist(g.p,m)>1.85&&!g.timers.evade?1:0});
    if(opened===null&&!wasWinding&&m.wind){
      moves.push(m.attack);
      respond=ms+20+400;
    }
    if(m.counterWindow>0)opened??=ms+20;
    if(opened===null&&!m.recovery)continue;
    const offset=opened===null?null:ms+20-opened;
    for(const style of ['Hybrid','Prototype','Painted']){
      for(const soft of style==='Painted'?[false]:[false,true])for(const quiet of [false,true]){
        rows.push({ms:ms+20,offset,attack:m.attack,outcome:m.outcome,window:m.counterWindow,
          recovery:m.recovery,style,soft,quiet,...measure(g,m,style,soft,quiet)});
      }
    }
    if(opened!==null&&!m.counterWindow)break;
  }
  assert(opened!==null&&rows.at(-1).window===0,'Expected a complete earned window');
  assert(rows.some(r=>r.offset===null),'Missing ordinary recovery control');
  return {seed,moves,opened,size:m.size,rows};
}
const trials=[22,44].map(sample);
assert.deepEqual(new Set(trials.map(t=>t.rows.find(r=>r.offset===0).attack)),new Set(['Slam','Sweep']),'Need both closing attacks');
for(const trial of trials)console.log(JSON.stringify(trial));
if(option==='--check'){
  const flagged=trials.flatMap(t=>t.rows).filter(r=>r.flag);
  if(flagged.length){
    console.error('Outlying transforms detected in',flagged.length,'samples. Inspect the emitted rows.');
    process.exitCode=1;
  }
}
