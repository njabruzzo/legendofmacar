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
async function main(){
  const output=path.resolve(process.argv[2]);
  const key=JSON.parse(fs.readFileSync(path.join(output,'key.json'),'utf8'));
  const {createCanvas,loadImage}=require('@napi-rs/canvas');
  const backgroundFile=path.join(output,'review','A','01-arrival.png');
  const background=await loadImage(backgroundFile);
  const evidence={protocol:'isolated-maul-motion-v1',fps,frameCount,
    backgroundHash:digest(backgroundFile),viewports,inputs:Array.from({length:frameCount},(_,i)=>sampleState(i)),builds:{}};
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
    evidence.builds[label]={sha,hashes};
  }
  assert.deepEqual(Object.keys(evidence.builds.A.hashes),Object.keys(evidence.builds.B.hashes));
  fs.writeFileSync(path.join(output,'motion-evidence.json'),JSON.stringify(evidence,null,2));
}
module.exports={fps,frameCount,viewports,sampleState,layout};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
