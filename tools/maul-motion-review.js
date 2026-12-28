/* Isolated first-person weapon motion on one matched dungeon backdrop.
 * Not a playthrough: replay the actual rig with deterministic inputs and
 * the production desktop/portrait hand placement, without the DOM HUD. */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {cleanRevision}=require('./gauntlet');
const fps=60,frameCount=132;
const viewports=Object.freeze([['desktop',560,315],['portrait',390,844]]);
function sampleState(frame){
  const time=frame/fps;
  const blocking=Math.max(0,Math.min(1,(time-.45)/.12,(1.02-time)/.12));
  const remaining=time>=1.2&&time<1.77?1.77-time:0;
  return {time,blocking,remaining,walk:0,sway:0};
}
function layout(width,height,portrait){
  const w=portrait?width*1.25:Math.min(width,height*1.77778),h=w*.75;
  return [portrait?width-w:(width-w)/2,height-h*(portrait?1:.75),w,h];
}
function digest(file){return createHash('sha256').update(fs.readFileSync(file)).digest('hex');}
function timingSummary(samples){
  assert(samples.length>0&&samples.every(x=>Number.isFinite(x)&&x>=0));
  const sorted=samples.slice().sort((a,b)=>a-b);
  const percentile=p=>sorted[Math.ceil(sorted.length*p)-1];
  return {frames:sorted.length,medianMs:percentile(.5),p95Ms:percentile(.95),
    p99Ms:percentile(.99),maxMs:sorted[sorted.length-1]};
}
// Isolate pose + native hand-canvas draw from PNG/video encoding. Warm
// both builds, alternate their order, and retain per-round variability.
function profileMaul(draws,now=()=>performance.now()){
  const labels=['A','B'],rounds=4;
  const states=Array.from({length:frameCount},(_,i)=>sampleState(i));
  const samples={A:[],B:[]},byRound={A:[],B:[]};
  for(const label of labels)for(const state of states)draws[label](state);
  for(let round=0;round<rounds;round++){
    for(const label of round%2?['B','A']:labels){
      const measured=[];
      for(const state of states){
        const start=now();draws[label](state);measured.push(now()-start);
      }
      samples[label].push(...measured);byRound[label].push(timingSummary(measured));
    }
  }
  return {protocol:'native-maul-pose-draw-v1',canvas:[1280,960],
    rounds,warmupFrames:frameCount,includes:'pose and isolated canvas draw; no compositing, encoding or browser FPS',
    builds:Object.fromEntries(labels.map(label=>[label,{...timingSummary(samples[label]),rounds:byRound[label]}]))};
}

// Count occupied pixels of the transparent weapon layer, not the backdrop.
function targetAlpha(image,cx,cy,radius,threshold=128){
  const {data,width,height}=image;
  let covered=0,samples=0;
  for(let y=Math.max(0,Math.ceil(cy-radius));y<=Math.min(height-1,Math.floor(cy+radius));y++){
    for(let x=Math.max(0,Math.ceil(cx-radius));x<=Math.min(width-1,Math.floor(cx+radius));x++){
      if((x-cx)**2+(y-cy)**2>radius**2)continue;
      samples++;
      if(data[(y*width+x)*4+3]>=threshold)covered++;
    }
  }
  return {covered,samples};
}
function targetCoverage(createCanvas,maul){
  const hand=createCanvas(1280,960),results={};
  const profiles={steady:ms=>({}),steering:ms=>({walk:Math.sin(.012*ms),sway:Math.cos(.012*ms)}),
    reduced:ms=>({quiet:true})};
  for(const [name,width,height] of [['landscape',480,270],['portrait',320,568]]){
    const canvas=createCanvas(width,height),ctx=canvas.getContext('2d');
    const placement=layout(width,height,height>width),targets=[0,16,32].flatMap(dy=>
      [-24,0,24].map(dx=>[width/2+dx,height/2+dy]));
    results[name]={viewport:[width,height],placement,targets,profiles:{}};
    for(const [profile,input] of Object.entries(profiles)){
      const rows=targets.map(([x,y])=>({x,y,samples:0,peak:0,total:0,contact:0}));
      for(let ms=0;ms<=570;ms+=5){
        const state={time:ms/1000,remaining:Math.max(0,maul.timing.duration-ms/1000),...input(ms)};
        maul.draw(hand,maul.pose(state));
        ctx.clearRect(0,0,width,height);
        ctx.drawImage(hand,...placement);
        const pixels=ctx.getImageData(0,0,width,height);
        for(const row of rows){
          const {covered,samples}=targetAlpha(pixels,row.x,row.y,16);
          row.samples=samples;row.peak=Math.max(row.peak,covered);row.total+=covered;
          if(ms===200)row.contact=covered;
        }
      }
      results[name].profiles[profile]=rows;
    }
  }
  return {protocol:'native-isolated-alpha-v1',radius:16,threshold:128,stepMs:5,frames:115,contactMs:200,
    limitation:'Transparent hand layer at motion-review layout; no game HUD, opponent depth, browser or physical-device acceptance',results};
}

async function main(){
  const output=path.resolve(process.argv[2]);
  const key=JSON.parse(fs.readFileSync(path.join(output,'key.json'),'utf8'));
  const {createCanvas,loadImage}=require('@napi-rs/canvas');
  const backgroundFile=path.join(output,'review','A','01-arrival.png');
  const background=await loadImage(backgroundFile);
  const evidence={protocol:'isolated-maul-motion-v1',fps,frameCount,
    backgroundHash:digest(backgroundFile),viewports,inputs:Array.from({length:frameCount},(_,i)=>sampleState(i)),builds:{}};
  const draws={};
  for(const label of ['A','B']){
    const root=key[label];
    assert.equal(cleanRevision(root),key.evidence[label].sha);
    const api=require(path.join(root,'src/first-person/Maul.js'));
    const canvas=createCanvas(1280,960);
    draws[label]=state=>api.draw(canvas,api.pose(state));
  }
  evidence.frameCost=profileMaul(draws);
  // Use the same background for both candidates to isolate the arms.
  for(const label of ['A','B']){
    const root=key[label],sha=cleanRevision(root);
    assert.equal(sha,key.evidence[label].sha);
    const maul=require(path.join(root,'src/first-person/Maul.js'));
    const hand=createCanvas(1280,960);
    const dest=path.join(output,'review',label,'motion');
    fs.mkdirSync(dest);
    const hashes={};
    for(const [name,width,height] of viewports){
      const frames=fs.mkdtempSync(path.join(os.tmpdir(),'macar-motion-'));
      try{
        const canvas=createCanvas(width,height),ctx=canvas.getContext('2d');
        const scale=Math.max(width/background.width,height/background.height);
        for(let i=0;i<frameCount;i++){
          ctx.clearRect(0,0,width,height);
          ctx.drawImage(background,(width-background.width*scale)/2,
            (height-background.height*scale)/2,background.width*scale,background.height*scale);
          maul.draw(hand,maul.pose(sampleState(i)));
          ctx.drawImage(hand,...layout(width,height,name==='portrait'));
          const png=canvas.toBuffer('image/png');
          fs.writeFileSync(path.join(frames,'frame-'+String(i).padStart(4,'0')+'.png'),png);
          // Idle, full guard, windup, contact and follow-through.
          if([12,48,78,84,90].includes(i)){
            const still=path.join(dest,name+'-'+i+'.png');
            fs.writeFileSync(still,png);hashes[path.basename(still)]=digest(still);
          }
        }
        const video=path.join(dest,name+'.mp4');
        execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-framerate',String(fps),
          '-i',path.join(frames,'frame-%04d.png'),'-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2',
          '-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart',video],{stdio:'inherit'});
        hashes[path.basename(video)]=digest(video);
      }finally{fs.rmSync(frames,{recursive:true,force:true});}
    }
    assert.equal(cleanRevision(root),sha);
    evidence.builds[label]={sha,hashes,targetCoverage:targetCoverage(createCanvas,maul)};
  }
  assert.deepEqual(Object.keys(evidence.builds.A.hashes),Object.keys(evidence.builds.B.hashes));
  fs.writeFileSync(path.join(output,'motion-evidence.json'),JSON.stringify(evidence,null,2));
}
module.exports={fps,frameCount,viewports,sampleState,layout,timingSummary,profileMaul,targetAlpha,targetCoverage};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
