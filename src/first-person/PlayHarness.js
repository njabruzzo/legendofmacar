// Boot Play's real document listeners and simulation with a headless display.
// Tests advance the animation clock explicitly, independent of host speed.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'..','..',file),'utf8');

module.exports=async function bootPlay({coarse=false,duel=false,audio={},firstDrawError,localStorage={getItem(){return null;},setItem(){}}}={}){
  const listeners={},elements={};
  const getElementById=id=>elements[id]??={
    events:{},addEventListener(name,fn){this.events[name]=fn;},querySelector(){return null;},querySelectorAll(){return [];},
    style:{removeProperty(){}},showModal(){this.open=true;},close(){this.open=false;}
  };
  const document={getElementById,addEventListener(name,fn){listeners[name]=fn;}};
  let game,step,now=100;
  if(duel){
    document.createElement=()=>({...getElementById('practice'),querySelector:()=>getElementById('begin'),remove(){}});
    document.body={appendChild(){}};
  }
  const ctx=vm.createContext({
    MACAR_DUEL:duel,console,document,addEventListener(name,fn){listeners[name]=fn;},matchMedia:q=>({matches:coarse&&q==='(pointer:coarse)'}),
    performance:{now:()=>now},setTimeout(){},clearTimeout(){},localStorage,...audio,
    requestAnimationFrame(fn){step=fn;},
    MACAR_BOOK:JSON.parse(read('src/campaign/maps/campaign-levels.json')),
    MacarView:{adapt(){},picture:()=>'',prepare(){},render(g){game=g;}}
  });
  let startupFailure,reportedError;
  if(firstDrawError){
    ctx.MacarView.render=()=>{throw firstDrawError;};
    ctx.MacarStartup={fail(message){startupFailure=message;}};
    ctx.console={...console,error(error){reportedError=error;}};
  }
  ctx.window=ctx;
  const run=file=>vm.runInContext(read(file),ctx,{filename:file});
  for(const [,file] of read('first-person.html').matchAll(/<script src="(src\/[^"]+\.js)"/g)){
    run(file);
    if(file.endsWith('/Underworld.js'))break;
  }
  run('src/first-person/Score.js');
  run('src/first-person/Play.js');
  await new Promise(resolve=>setImmediate(resolve));
  if(duel)elements.begin.onclick();
  if(firstDrawError){
    assert.equal(reportedError,firstDrawError);
    assert.ok(startupFailure&&!step,'startup failed before animation');
    return {startupFailure,document,elements,listeners};
  }
  assert.ok(elements.loading.hidden&&game&&step,'game booted');
  return {view:ctx.MacarView,get game(){return game;},document,elements,listeners,frame:(ms=50)=>step(now+=ms),
    // Supply an absolute RAF timestamp without changing the performance clock.
    frameAt:timestamp=>step(timestamp)};
};
