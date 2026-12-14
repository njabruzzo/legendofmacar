/* Capture matched world-only poses in two trusted Macar working trees.
 * Node + @napi-rs/canvas. Keep output and the key outside both checkouts. */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {randomInt}=require('node:crypto');
const assert=require('node:assert/strict');
const {createCanvas,loadImage}=require('@napi-rs/canvas');

async function capture(root,dest){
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
  let seed=219;
  context.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  vm.runInContext('Math.random=random',context);
  for(const [,file] of html.matchAll(/<script src="(src\/[^"]+\.js)"/g)){
    if(file.endsWith('/Play.js'))break;
    vm.runInContext(read(file),context,{filename:file});
  }
  const {MacarView:view,MacarWorld:world}=context;
  view.prepare();
  const fresh=()=>new world.Expedition(JSON.parse(read('src/campaign/maps/campaign-levels.json')),null,context.random);
  const frame=(g,name)=>{
    view.render(g,false,'Hybrid');
    fs.writeFileSync(path.join(dest,name+'.png'),elements.scene.toBuffer('image/png'));
  };
  fs.mkdirSync(dest,{recursive:true});
  const game=fresh();
  frame(game,'01-arrival');
  for(let i=0;i<96;i++)game.tick(1/60,{forward:1});
  frame(game,'02-walk');
  for(const foe of ['orc','wolf','spiderHuge','goblin','duergar']){
    const g=fresh();
    Object.assign(g.p,{x:32,y:66.4,yaw:0,pitch:foe==='orc'||foe==='duergar'?-.202:foe==='goblin'?-.31:-.43});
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
}

async function main(){
  const [a,b,out]=process.argv.slice(2);
  assert(a&&b&&out,'Usage: node tools/gauntlet.js checkout1 checkout2 new-output-directory');
  const roots=[a,b].map(p=>fs.realpathSync(p));
  assert.notEqual(roots[0],roots[1]);
  if(randomInt(2))roots.reverse();
  fs.mkdirSync(out);
  for(const [i,root] of roots.entries())await capture(root,path.join(out,'review','AB'[i]));
  fs.writeFileSync(path.join(out,'key.json'),JSON.stringify({A:roots[0],B:roots[1]},null,2));
  console.log('Ready for review. Share only the review directory with the critic.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
