// Boot Play's real document listeners and simulation with a headless display.
// Tests advance the animation clock explicitly, independent of host speed.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'..','..',file),'utf8');

module.exports=async function bootPlay({coarse=false}={}){
  const listeners={},elements={};
  const getElementById=id=>elements[id]??={
    addEventListener(){},querySelector(){return null;},querySelectorAll(){return [];},
    style:{removeProperty(){}},showModal(){this.open=true;},close(){this.open=false;}
  };
  const document={getElementById,addEventListener(name,fn){listeners[name]=fn;}};
  let game,step,now=100;
  const ctx=vm.createContext({
    console,document,addEventListener(){},matchMedia:q=>({matches:coarse&&q==='(pointer:coarse)'}),
    setTimeout(){},clearTimeout(){},localStorage:{getItem(){return null;},setItem(){}},
    requestAnimationFrame(fn){step=fn;},
    MACAR_BOOK:JSON.parse(read('src/campaign/maps/campaign-levels.json')),
    MacarView:{adapt(){},picture:()=>'',prepare(){},render(){}}
  });
  ctx.window=ctx;
  const run=file=>vm.runInContext(read(file),ctx,{filename:file});
  for(const [,file] of read('first-person.html').matchAll(/<script src="(src\/[^"]+\.js)"/g)){
    run(file);
    if(file.endsWith('/Underworld.js'))break;
  }
  ctx.MacarWorld.Expedition=class extends ctx.MacarWorld.Expedition{
    constructor(...args){super(...args);game=this;}
  };
  run('src/first-person/Play.js');
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(elements.loading.hidden&&game&&step,'game booted');
  return {game,document,elements,listeners,frame:(ms=50)=>step(now+=ms)};
};
