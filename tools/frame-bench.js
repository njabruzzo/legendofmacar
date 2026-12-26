#!/usr/bin/env node
'use strict';
/**
 * Measure the live first-person page in Chrome.
 *   CHROME=/usr/bin/google-chrome node tools/frame-bench.js [--frames 240] [--repeat 3] [--scene fight] [--device desktop]
 *     [--root ../other-checkout] [--json out.json]
 * Needs puppeteer-core (or PUPPETEER_CORE=/path/to/puppeteer-core).
 *
 * The page's own animation callback is stepped by hand, 16.67 simulated ms at
 * a time, so every build plays identical frames whatever the machine speed.
 * Reported per frame:
 *   cpu    main-thread time in the callback (simulation, HUD, mesh building, GL calls)
 *   total  cpu plus finishing the GPU work, forced with a one-pixel readback
 *   draws, vertices, uploadKB   exact GL workload, independent of hardware
 *
 * Compare builds on one machine. A software renderer (SwiftShader) takes
 * seconds per frame and says nothing about a real GPU. There, triangles are
 * counted but not drawn, total is omitted and cpu excludes the driver's draw
 * work. The renderer is always printed. Counts are comparable everywhere.
 * Adaptive resolution is held at full quality; otherwise a slow run would
 * lower its own resolution and look faster.
 */
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const devices={
  desktop:{width:1920,height:1080,deviceScaleFactor:1},
  phone:{width:390,height:844,deviceScaleFactor:3,isMobile:true,hasTouch:true}
};
// Rooms are chosen by content, so the scenes survive map edits.
const scenes={
  // A true first launch: no save, and the camera tilted down at the fallen.
  opening:{floor:1,fresh:true},
  // The same room resumed from a save, looking level to the north.
  entrance:{floor:1,room:'start'},
  // The sealed south gate only. The four brothers lie north of this camera.
  collapse:{floor:1,room:'start',yaw:Math.PI},
  company:{floor:1,room:'start',kin:true,behind:true},
  fight:{floor:4,room:'crowd',kin:true,fight:true},
  boss:{floor:9,room:'boss',kin:true,fight:true},
  walk:{floor:6,room:'start',kin:true,walk:true}
};
/** Validate everything before Chrome starts. A bad value must not run forever. */
function parse(args){
  const options={frames:240,repeat:3,scene:'',device:'',root:path.join(__dirname,'..'),json:''};
  for(let i=0;i<args.length;i+=2){
    const name=args[i].slice(2),value=args[i+1];
    if(!args[i].startsWith('--')||!Object.hasOwn(options,name))throw Error('Unknown option '+args[i]);
    if(value===undefined||value===''||value.startsWith('--'))throw Error('--'+name+' needs a value');
    options[name]=value;
  }
  for(const [name,least,most] of [['frames',20,100000],['repeat',1,100]]){
    const n=Number(options[name]);
    if(!Number.isSafeInteger(n)||n<least||n>most)throw Error('--'+name+' must be a whole number from '+least+' to '+most);
    options[name]=n;
  }
  for(const [name,known] of [['scene',scenes],['device',devices]])
    if(options[name]&&!Object.hasOwn(known,options[name]))throw Error('Unknown '+name+' '+options[name]+'. Choose '+Object.keys(known).join(', '));
  options.root=path.resolve(options.root);
  return options;
}
let frames,repeat,only,onlyDevice,root,out;

const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png','.ogg':'audio/ogg','.mp3':'audio/mpeg'};
const serve=()=>new Promise(resolve=>{
  const server=http.createServer((request,response)=>{
    const file=path.join(root,decodeURIComponent(request.url.split('?')[0]));
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){response.writeHead(404);return response.end();}
    response.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});
    fs.createReadStream(file).pipe(response);
  });
  server.listen(0,'127.0.0.1',()=>resolve(server));
});

// Runs before any page script: take over the clock and count GL work.
function instrument(){
  const bench=window.bench={now:1000,callback:null,draws:0,vertices:0,bytes:0,errors:[],raster:true};
  window.requestAnimationFrame=fn=>{bench.callback=fn;return 1;};
  // Events compare against this clock, so it must agree with frame timestamps.
  const real=performance.now.bind(performance);
  bench.real=real;performance.now=()=>bench.now;
  let seed=219;Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  addEventListener('error',e=>bench.errors.push(String(e.message)));
  const GL=WebGLRenderingContext.prototype,{drawArrays,bufferData,bufferSubData}=GL;
  const {getParameter}=GL;
  GL.drawArrays=function(mode,first,count){
    if(!bench.gl){
      bench.gl=this;
      const info=this.getExtension('WEBGL_debug_renderer_info');
      bench.renderer=getParameter.call(this,info?info.UNMASKED_RENDERER_WEBGL:this.RENDERER);
      bench.raster=!/swiftshader|llvmpipe|software/i.test(bench.renderer);
    }
    bench.draws++;bench.vertices+=count;
    if(bench.raster)return drawArrays.call(this,mode,first,count);
  };
  GL.bufferData=function(target,data,usage){bench.bytes+=typeof data==='number'?data:data?.byteLength||0;return bufferData.call(this,target,data,usage);};
  GL.bufferSubData=function(target,offset,data){bench.bytes+=data.byteLength;return bufferSubData.call(this,target,offset,data);};
}

// Build the scene through the engine's own save format, then boot it normally.
function prepareSave(scene){
  const book=JSON.parse(scene.book);
  const g=new MacarWorld.Expedition(book);
  if(scene.floor>1)for(let n=1;n<scene.floor;n++){g.floor.guard=g.floor.lever=true;g.travel(n+1);}
  if(scene.kin)for(const a of g.s.party)a.up=true;
  const boss=g.data.boss?.key,groups=Object.entries(g.floor.foes);
  const pick=scene.room==='boss'?groups.find(([,list])=>list.some(m=>m.key===boss)):
    scene.room==='crowd'?groups.filter(([,list])=>!list.some(m=>m.key===boss)).sort((a,b)=>b[1].length-a[1].length)[0]:null;
  const area=g.world.areas[pick?+pick[0]:0];
  g.s.eye={x:area.x,y:area.y+(scene.yaw?0:2.45),yaw:scene.yaw||0,pitch:0,stamina:100};
  if(!g.world.free(g.s.eye.x,g.s.eye.y,.3))g.s.eye.y=area.y;
  g.s.ix=area.ix;
  localStorage.clear();
  localStorage.setItem('legendofmacar.underworld.book1.v2',JSON.stringify(g.s));
  localStorage.setItem('legendofmacar.underworld.book1.v2.options',JSON.stringify({behindMacar:!!scene.behind}));
}

async function measure(browser,base,book,device,name){
  const context=await browser.createBrowserContext(),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.setViewport(devices[device]);
    await page.evaluateOnNewDocument(instrument);
    const open=async()=>{
      await page.goto(base+'/first-person.html',{waitUntil:'load',timeout:120000});
      await page.waitForFunction(()=>bench.errors.length||window.MacarStartup?.failed||
        bench.callback&&document.getElementById('loading').hidden,{timeout:120000,polling:100});
      const broken=await page.evaluate(()=>bench.errors[0]||(window.MacarStartup?.failed?document.getElementById('loading').innerText:''));
      if(broken)throw Error(device+' '+name+': the page did not start: '+broken.replace(/\s+/g,' '));
    };
    await open();
    // Leaving the page autosaves. Replace that save as the last action.
    const save=!scenes[name].fresh&&await page.evaluate((source,scene)=>{
      (0,eval)('('+source+')')(scene);
      return Object.entries(localStorage);
    },prepareSave.toString(),{...scenes[name],book});
    if(save){
      await page.evaluateOnNewDocument(entries=>{for(const [k,v] of entries)localStorage.setItem(k,v);},save);
      await open();
    }
    const result=await page.evaluate(async({frames,scene})=>{
      let g;
      const {tick}=MacarWorld.Expedition.prototype;
      MacarWorld.Expedition.prototype.tick=function(dt,input={}){
        g=this;
        // Keep everyone standing. The dragon can fell an ordinary Macar at once.
        for(const a of this.s.party)a.hp=a.max=scene.fight?100000:a.max;
        if(scene.fight){
          // Start through the game's own alert. Setting a chase directly
          // leaves combat, enemy attacks and their effects switched off.
          for(const m of this.mobs)if(m.ix===this.s.ix&&m.hp>0)m.hp=Math.max(m.hp,1000);
          if(!this.s.combat)this.alert(this.s.ix);
        }
        return tick.call(this,dt,scene.walk?{...input,forward:1,turn:.35}:input);
      };
      MacarView.adapt=()=>{};
      const pixel=new Uint8Array(4),rows=[];
      const warm=60;
      let fighting=0;
      for(let i=0;i<warm+frames;i++){
        bench.now+=1000/60;
        bench.draws=bench.vertices=bench.bytes=0;
        const callback=bench.callback,start=bench.real();
        callback(bench.now);
        const cpu=bench.real()-start,gl=bench.gl;
        // finish() may return early in Chrome. Reading a pixel cannot.
        if(bench.raster)gl?.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        const total=bench.real()-start;
        if(i>=warm&&g?.s.combat&&g.mobs.some(m=>m.hp>0&&m.mode==='chase'&&m.ix===g.s.ix))fighting++;
        if(i>=warm)rows.push([cpu,total,bench.draws,bench.vertices,bench.bytes/1024]);
        if(i%20===19)await new Promise(resolve=>setTimeout(resolve,0));
      }
      const canvas=document.getElementById('scene');
      return {rows,fighting,raster:bench.raster,renderer:bench.renderer,
        canvas:canvas.width+'x'+canvas.height,floor:g?.s.n,room:g?.room.name,enemies:g?.mobs.filter(m=>m.mode==='chase').length,
        company:g?.company.length,paused:document.getElementById('modal').open,heap:performance.memory?.usedJSHeapSize/1048576,errors:bench.errors};
    },{frames,scene:scenes[name]});
    errors.push(...result.errors);
    if(errors.length)throw Error(device+' '+name+': '+errors[0]);
    // A paused or empty scene would look wonderfully fast.
    if(result.paused||!result.floor)throw Error(device+' '+name+': the game was not running');
    if(result.floor!==scenes[name].floor)throw Error(device+' '+name+': expected floor '+scenes[name].floor+', got '+result.floor);
    if(scenes[name].fight&&result.fighting!==frames)throw Error(device+' '+name+': combat was active in only '+result.fighting+' of '+frames+' frames');
    if(!result.renderer)throw Error(device+' '+name+': WebGL did not start, so there is no workload to measure');
    return result;
  }finally{await context.close();}
}

const percentile=(sorted,p)=>sorted[Math.min(sorted.length-1,Math.ceil(sorted.length*p)-1)];
const median=list=>percentile([...list].sort((a,b)=>a-b),.5);
function summarize(runs){
  const series=(run,i)=>run.rows.map(row=>row[i]).sort((a,b)=>a-b);
  // Take the median of the repeats, so one noisy run cannot decide a result.
  const over=(i,p)=>median(runs.map(run=>percentile(series(run,i),p)));
  return {cpuP50:over(0,.5),cpuP95:over(0,.95),cpuP99:over(0,.99),...(runs[0].raster?{totalP50:over(1,.5),totalP95:over(1,.95)}:{}),
    draws:over(2,.5),vertices:over(3,.5),uploadKB:over(4,.5),heapMB:median(runs.map(run=>run.heap))};
}

async function main(){
  ({frames,repeat,scene:only,device:onlyDevice,root,json:out}=parse(process.argv.slice(2)));
  const puppeteer=require(process.env.PUPPETEER_CORE||'puppeteer-core');
  const server=await serve(),base='http://127.0.0.1:'+server.address().port;
  const book=fs.readFileSync(path.join(root,'src/campaign/maps/campaign-levels.json'),'utf8');
  let browser;
  try{
    browser=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:true,
      args:['--no-sandbox','--enable-precise-memory-info',...(process.env.CHROME_ARGS||'').split(' ').filter(Boolean)]});
    const results=[];
    for(const device of Object.keys(devices)){
      if(onlyDevice&&device!==onlyDevice)continue;
      for(const name of Object.keys(scenes)){
        if(only&&name!==only)continue;
        const runs=[];
        for(let i=0;i<repeat;i++)runs.push(await measure(browser,base,book,device,name));
        const {renderer,raster,canvas,room,floor,enemies,company}=runs[0];
        results.push({device,scene:name,floor,room,enemies,company,canvas,renderer,raster,fighting:runs.map(run=>run.fighting),...summarize(runs)});
        console.log('measured '+device+' '+name+' · '+room+' · '+canvas);
      }
    }
    const report={root,chrome:await browser.version(),node:process.version,frames,repeat,renderer:results[0].renderer,results};
    console.log('\n'+report.chrome+' · '+report.renderer);
    if(!results[0].raster)console.log('Software renderer: triangles were counted, not drawn. No GPU timing was measured.');
    console.table(results.map(r=>({device:r.device,scene:r.scene,'cpu p50':+r.cpuP50.toFixed(2),'cpu p95':+r.cpuP95.toFixed(2),'cpu p99':+r.cpuP99.toFixed(2),
      'total p95':r.raster?+r.totalP95.toFixed(1):'n/a','combat frames':Math.min(...r.fighting)+'/'+frames,draws:r.draws,vertices:r.vertices,uploadKB:+r.uploadKB.toFixed(0),heapMB:+r.heapMB.toFixed(0)})));
    if(out)fs.writeFileSync(out,JSON.stringify(report,null,1)+'\n');
  }finally{await browser?.close();server.close();}
}
if(require.main===module)main().catch(error=>{console.error(error);process.exitCode=1;});
module.exports={parse};
