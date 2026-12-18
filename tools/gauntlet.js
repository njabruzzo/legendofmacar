/* Capture matched world-only poses in two trusted Macar working trees.
 * Node + @napi-rs/canvas. Keep output and the key outside both checkouts. */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {randomInt,createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
function scenarioFactory(create,seed=219){
  let state=seed;
  const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
  const fresh=()=>{state=seed;return create(random)};
  return {random,fresh};
}

// Keep provenance outside the blind review directory. Refuse to identify
// dirty or moving worktrees as immutable commits.
function cleanRevision(root){
  const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
  const sha=git('rev-parse','HEAD');
  assert(/^[0-9a-f]{40}$/.test(sha),'Expected a full commit SHA');
  assert.equal(git('status','--porcelain','--untracked-files=normal'),'','Dirty capture checkout: '+root);
  return sha;
}
function frameHashes(dir){
  return Object.fromEntries(fs.readdirSync(dir).filter(name=>name.endsWith('.png')).sort().map(name=>
    [name,createHash('sha256').update(fs.readFileSync(path.join(dir,name))).digest('hex')]));
}
function matchedFrames(a,b){
  const names=Object.keys(a);
  assert(names.length>0,'No captured frames');
  assert.deepEqual(names,Object.keys(b),'Capture scenarios do not match');
  return names.length;
}

// Keep the original five encounters unchanged and add both skeleton variants.
const attackCases=Object.freeze(['orc','wolf','spiderHuge','goblin','duergar','skeleton','fangedSkeleton']);
function attackScene(g,foe,frame){
  Object.assign(g.p,{x:32,y:66.4,yaw:0,pitch:['orc','duergar','skeleton','fangedSkeleton'].includes(foe)?-.202:foe==='goblin'?-.31:-.43});
  g.mobs=[];g.spawn(0,[foe],false);
  const m=g.mobs[0],y=g.p.y-(foe==='wolf'?1.6:2.12);
  Object.assign(m,{x:g.p.x,sx:g.p.x,y,sy:y,yaw:Math.PI,cd:0});
  g.alert(0);m.cd=0;g.tick(.01);
  assert(m.wind>0,'Expected '+foe+' to wind up');
  const contact=Math.ceil(m.wind*80);
  const times=[0,Math.round(.55*contact),Math.round(.84*contact),contact,contact+8,contact+20];
  for(let i=0;i<=times.at(-1);i++){
    if(times.includes(i))frame(g,foe+'-'+times.indexOf(i));
    g.tick(1/80,{block:i>contact-10});
  }
  assert(m.hits===1,'Missing impact for '+foe);
}

// Fix the camera and sample front, side and rear silhouettes of a real corpse.
// A scripted lethal fixture uses the normal cleanup path; it is not a damage test.
const collapseBearings=Object.freeze([['front',Math.PI],['side',Math.PI/2],['rear',0]]);
const collapseFrames=Object.freeze([0,.18,.42,.76,1]);
function collapseScene(g,foe,heading,frame){
  Object.assign(g.p,{x:32,y:66.4,yaw:0,pitch:-.31});
  g.mobs=[];g.spawn(0,[foe],false);
  const m=g.mobs[0];
  Object.assign(m,{x:32,sx:32,y:64.28,sy:64.28,yaw:heading,hp:0});
  g.cleanup();
  const body=g.corpses.find(c=>c.key===foe);
  assert(body&&body.fallenAt===g.time,'Missing new corpse for '+foe);
  assert(!g.mobs.includes(m),'Defeated foe still active');
  const start=g.time;
  for(const [i,elapsed] of collapseFrames.entries()){
    g.time=start+elapsed;
    frame(g,i);
  }
}

// Exercise real recruitment, rather than setting party flags on an untouched
// entrance. Keep a fixed view of each body through its complete revival.
const awakeningOrigins=Object.freeze([1,2,3,4]);
const awakeningTicks=Object.freeze([0,21,42,63,82,83,84,85,86,90]);
function awakenCompany(g,frame=()=>{}){
  for(const origin of awakeningOrigins){
    const item=g.items.find(o=>o.spirit&&o.origin===origin);
    assert(item,'Missing fallen brother '+origin);
    Object.assign(g.p,{x:item.x,y:item.y+1.3,
      yaw:0,pitch:-.38});
    assert.equal(g.nearby()?.act,item.act,'Recruitment target '+origin);
    frame(g,item.art+'-awake-before');
    g.command('use');
    assert(g.s.party[origin].up,'Recruitment failed '+origin);
    assert.equal(g.revivals.filter(a=>a.art===item.art).length,1);
    for(let tick=0;tick<=awakeningTicks.at(-1);tick++){
      if(awakeningTicks.includes(tick))frame(g,item.art+'-awake-'+tick);
      if(tick<awakeningTicks.at(-1))g.tick(1/60);
    }
    assert(!g.revivals.some(a=>a.art===item.art),'Revival did not finish');
    assert(!g.items.some(o=>o.spirit&&o.origin===origin),'Body still interactable');
  }
  assert.equal(g.company.length,awakeningOrigins.length);
}

// Retain the world-only comparisons. For the selected player-action
// samples, also composite the actual hand canvas in the default desktop
// layout (screen.css: centred 4:3, bottom-aligned, translated 25%).
// This excludes DOM HUD and CSS filters; it is not a browser screenshot.
const maulComparisonNames=Object.freeze([
  '01-arrival','02-walk',
  ...Array.from({length:6},(_,i)=>'orc-'+i),
  'hall-066','hall-072','hall-084','hall-096','hall-120'
]);
function composeMaul(createCanvas,scene,maul){
  const {width,height}=scene;
  const canvas=createCanvas(width,height),ctx=canvas.getContext('2d');
  const w=Math.min(width,1.77778*height),h=w*.75;
  ctx.drawImage(scene,0,0);
  ctx.drawImage(maul,(width-w)/2,height-h*.75,w,h);
  return canvas;
}

async function capture(root,dest){
  const {createCanvas,loadImage}=require('@napi-rs/canvas');
  const read=name=>fs.readFileSync(path.join(root,name),'utf8');
  const html=read('first-person.html');
  const canvas=()=>createCanvas(1,1);
  const elements={game:{clientWidth:560,clientHeight:315},scene:canvas(),torch:canvas(),maul:canvas()};
  elements.flash={style:{}};elements.torch.style={};elements.maul.style={};
  for(const [,id,file] of html.matchAll(/<img id="(sheet-[^"]+)" src="([^"]+)"/g)){
    elements[id]=await loadImage(path.join(root,file));
  }
  const context=vm.createContext({console,document:{getElementById:id=>elements[id],createElement:canvas}});
  context.window=context;
  // Each encounter starts with the same random stream, even when prior AI decisions diverge.
  const {random,fresh}=scenarioFactory(rng=>new world.Expedition(JSON.parse(read('src/campaign/maps/campaign-levels.json')),null,rng));
  context.random=random;
  // Bind the sandbox's own Math once to avoid VM global proxy reads per pixel.
  vm.runInContext('const Math=globalThis.Math; Math.random=random;',context);
  for(const [,file] of html.matchAll(/<script src="(src\/[^"]+\.js)"/g)){
    if(file.endsWith('/Play.js'))break;
    vm.runInContext(read(file),context,{filename:file});
  }
  const {MacarView:view,MacarWorld:world}=context;
  view.prepare();
  const frame=(g,name)=>{
    view.render(g,false,'Hybrid');
    fs.writeFileSync(path.join(dest,name+'.png'),elements.scene.toBuffer('image/png'));
    if(maulComparisonNames.includes(name)){
      const combined=composeMaul(createCanvas,elements.scene,elements.maul);
      fs.writeFileSync(path.join(dest,'hands-'+name+'.png'),combined.toBuffer('image/png'));
    }
  };
  fs.mkdirSync(dest,{recursive:true});
  const game=fresh();
  frame(game,'01-arrival');
  for(let i=0;i<96;i++)game.tick(1/60,{forward:1});
  frame(game,'02-walk');
  for(const foe of attackCases)attackScene(fresh(),foe,frame);
  for(const foe of ['skeleton','fangedSkeleton'])for(const [label,heading] of collapseBearings)
    collapseScene(fresh(),foe,heading,(g,i)=>frame(g,foe+'-fall-'+label+'-'+i));
  awakenCompany(fresh(),frame);
  // A full company against a mixed pack. Match the player input and
  // clock across builds even when hit rolls or AI decisions diverge.
  for(const [label,pack] of [['hall',['goblin','orc','duergar']],['web',['wolf','spiderHuge','phasespider']]]){
    const g=fresh();
    awakenCompany(g);
    Object.assign(g.p,{x:32,y:66.4,yaw:0,pitch:-.14});
    g.rally();g.mobs=[];
    if(label==='hall')frame(g,'03-rally');
    g.spawn(0,pack,false);
    for(const [i,m] of g.mobs.entries()){
      m.x=m.sx=32+(i-1)*1.6;m.y=m.sy=i===1?60.1:59.1;
      m.yaw=Math.PI;m.hp=m.max=i===1?26:14;
    }
    g.alert(0);
    for(let i=0;i<=120;i++){
      const t=i/24;
      g.p.pitch=-.145-.095*Math.min(1,t/2)-(label==='web'?.19:0);
      g.p.yaw=.09*Math.sin(1.37*t);
      for(let k=0;k<3;k++)g.tick(1/72,{forward:t<.47?1:0,block:t>2.41&&t<2.98,attack:t>3.35&&t<4.12});
      if([36,54,60,66,72,78,84,96,120].includes(i))frame(g,label+'-'+String(i).padStart(3,'0'));
    }
  }
}

async function main(){
  const [a,b,out]=process.argv.slice(2);
  assert(a&&b&&out,'Usage: node tools/gauntlet.js checkout1 checkout2 new-output-directory');
  const roots=[a,b].map(p=>fs.realpathSync(p));
  assert.notEqual(roots[0],roots[1]);
  if(randomInt(2))roots.reverse();
  const target=path.resolve(out);
  const dest=path.join(fs.realpathSync(path.dirname(target)),path.basename(target));
  for(const root of roots){
    const relative=path.relative(root,dest);
    assert(relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative),
      'Output must be outside both checkouts');
  }
  const revisions=roots.map(cleanRevision);
  fs.mkdirSync(dest);
  const evidence={};
  for(const [i,root] of roots.entries()){
    const label='AB'[i],dir=path.join(dest,'review',label);
    await capture(root,dir);
    assert.equal(cleanRevision(root),revisions[i],'Checkout changed during capture');
    evidence[label]={sha:revisions[i],frames:frameHashes(dir)};
  }
  const frameCount=matchedFrames(evidence.A.frames,evidence.B.frames);
  // Recheck both roots after the pair, not just after their own captures.
  roots.forEach((root,i)=>assert.equal(cleanRevision(root),revisions[i],'Checkout changed during comparison'));
  fs.writeFileSync(path.join(dest,'key.json'),JSON.stringify({
    A:roots[0],B:roots[1],protocol:'software-pose-v6',seed:219,viewport:[560,315],
    renderer:'software',style:'Hybrid',handLayout:'default desktop, no DOM HUD or CSS filters',frameCount,evidence
  },null,2));
  console.log('Ready for review. Share only the review directory with the critic.');
}
module.exports={scenarioFactory,cleanRevision,frameHashes,matchedFrames,attackCases,attackScene,collapseBearings,collapseFrames,collapseScene,awakeningOrigins,awakeningTicks,awakenCompany,maulComparisonNames,composeMaul};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
