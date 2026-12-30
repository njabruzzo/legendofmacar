'use strict';
// Dry, offline Web Audio comparison of two trusted Score.js revisions.
// node tools/reunion-audition.js <40-char baseline SHA> <40-char candidate SHA> <new output directory>
// Requires the same puppeteer-core and Chrome as protected-assets-render-smoke.
// Share only output/blind/ with listeners. Keep key.json with the coordinator.
// RMS matching is a level control, not a perceptual loudness measurement.
// This does not certify the in-game orchestral mix or physical playback.
const RATE=48000, SECONDS=2, PHRASES=[[1,false],[2,false],[3,false],[4,false],[1,true]];

async function renderCueSet({rate,seconds,phrases}){
  const samples=new Float32Array(rate*seconds*phrases.length);
  for(let i=0;i<phrases.length;i++){
    const [brother,complete]=phrases[i];
    const ctx=new OfflineAudioContext(1,rate*seconds,rate);
    globalThis.MacarScore.signal(ctx,ctx.destination,brother,0,1,complete);
    const rendered=await ctx.startRendering();
    samples.set(rendered.getChannelData(0),i*rate*seconds);
  }
  // Explicit little endian for transport, independent of browser byte order.
  const bytes=new Uint8Array(samples.length*4),view=new DataView(bytes.buffer);
  for(let i=0;i<samples.length;i++)view.setFloat32(i*4,samples[i],true);
  let binary='';
  for(let i=0;i<bytes.length;i+=16384)
    binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(binary);
}

function metrics(samples){
  if(!samples.length)throw Error('Empty cue set');
  let sum=0,peak=0;
  for(const s of samples){
    if(!Number.isFinite(s))throw Error('Nonfinite cue sample');
    sum+=s*s;peak=Math.max(peak,Math.abs(s));
  }
  const rms=Math.sqrt(sum/samples.length);
  if(rms<1e-6)throw Error('Silent cue set');
  return {rms,peak};
}

function matchPair(a,b){
  if(a.length!==b.length)throw Error('Mismatched cue lengths');
  const stats=[metrics(a),metrics(b)];
  const target=Math.min(.1,...stats.map(s=>.85*s.rms/s.peak));
  return [a,b].map((samples,i)=>{
    const gain=target/stats[i].rms;
    const matched=Float32Array.from(samples,s=>s*gain);
    return {samples:matched,gain,before:stats[i],after:metrics(matched)};
  });
}

function wave(samples,rate=RATE){
  const bytes=new Uint8Array(44+samples.length*2),d=new DataView(bytes.buffer);
  const word=(at,s)=>{for(let i=0;i<s.length;i++)bytes[at+i]=s.charCodeAt(i);};
  word(0,'RIFF');d.setUint32(4,bytes.length-8,true);word(8,'WAVE');
  word(12,'fmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);
  d.setUint16(22,1,true);d.setUint32(24,rate,true);d.setUint32(28,rate*2,true);
  d.setUint16(32,2,true);d.setUint16(34,16,true);word(36,'data');
  d.setUint32(40,samples.length*2,true);
  for(let i=0;i<samples.length;i++){
    const s=samples[i];
    if(!Number.isFinite(s)||Math.abs(s)>1)throw Error('Invalid or clipped PCM');
    d.setInt16(44+i*2,Math.round(s*32767),true);
  }
  return bytes;
}

// Listener copy is self-contained, with no revision names, statistics or key.
function listenerPage(a,b){
  const audio=(label,bytes)=>`<section><h2>Version ${label}</h2><audio controls preload="metadata" aria-label="Version ${label}" src="data:audio/wav;base64,${Buffer.from(bytes).toString('base64')}"></audio><p><a download="Macar-Reunion-${label}.wav">Download WAV ${label}</a></p><p role="status" hidden>Playback unavailable here. Download the WAV above and open it in your device’s audio player.</p></section>`;
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Macar reunion audition</title><style>body{font:18px system-ui,sans-serif;max-width:38rem;margin:2rem auto;padding:0 1rem;line-height:1.5}audio{width:100%}section{margin:1.5rem 0}</style><main><h1>Macar reunion audition</h1><p>Four brother awakening cues followed by the final reunion. Listen to each at the same device volume. Compare emotional resolution, identity, warmth and fatigue. These dry cues are RMS-matched, not matched for perceived loudness or in-game mix.</p>'+audio('A',a)+audio('B',b)+'<p>Choose A, B, or neither. No revision identities are included.</p></main><script>const clips=[...document.querySelectorAll("audio")];for(const clip of clips){const section=clip.parentElement,link=section.querySelector("a"),status=section.querySelector("[role=status]");link.href=clip.getAttribute("src");const showError=()=>{status.hidden=false;};clip.addEventListener("error",showError);clip.addEventListener("loadedmetadata",()=>{status.hidden=true;});if(clip.error)showError();clip.addEventListener("play",()=>{if(clip.paused)return;for(const other of clips){if(other!==clip)other.pause();}});}</script></html>';
}

async function main(){
  const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
  const {randomInt}=require('node:crypto');
  const [baseline,candidate,out]=process.argv.slice(2);
  if(!out||![baseline,candidate].every(s=>/^[a-f0-9]{40}$/i.test(s||''))||baseline===candidate)
    throw Error('Usage: node tools/reunion-audition.js <baseline SHA> <candidate SHA> <new directory>');
  const root=path.join(__dirname,'..');
  const sources=[baseline,candidate].map(sha=>execFileSync('git',['show',sha+':src/first-person/Score.js'],{cwd:root,encoding:'utf8'}));
  const puppeteer=require(process.env.PUPPETEER_CORE||'puppeteer-core');
  const browser=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
  const raw=[];
  try{
    for(const source of sources){
      const page=await browser.newPage();
      try{
        await page.addScriptTag({content:source});
        const encoded=await page.evaluate(renderCueSet,{rate:RATE,seconds:SECONDS,phrases:PHRASES});
        const bytes=Buffer.from(encoded,'base64'),length=RATE*SECONDS*PHRASES.length;
        if(bytes.length!==length*4)throw Error('Unexpected offline render length');
        const samples=Float32Array.from({length},(_,i)=>bytes.readFloatLE(i*4));
        for(let i=0;i<PHRASES.length;i++)metrics(samples.subarray(i*RATE*SECONDS,(i+1)*RATE*SECONDS));
        raw.push(samples);
      }finally{await page.close();}
    }
  }finally{await browser.close();}
  const matched=matchPair(...raw);
  const dir=path.resolve(out);
  fs.mkdirSync(dir);
  const blind=path.join(dir,'blind');fs.mkdirSync(blind);
  const order=randomInt(2)?[1,0]:[0,1],key={sampleRate:RATE,secondsPerPhrase:SECONDS,phrases:PHRASES,files:{}};
  const blindWaves=[];
  for(const [index,which] of order.entries()){
    const name=index?'B.wav':'A.wav',entry=matched[which];
    const bytes=wave(entry.samples);
    blindWaves.push(bytes);
    fs.writeFileSync(path.join(blind,name),bytes);
    key.files[name]={sha:[baseline,candidate][which],gain:entry.gain,before:entry.before,after:entry.after};
  }
  fs.writeFileSync(path.join(blind,'listen.html'),listenerPage(...blindWaves));
  fs.writeFileSync(path.join(dir,'key.json'),JSON.stringify(key,null,2)+'\n');
  console.log('Blind A/B files ready. Share only the blind folder; compare warmth, clarity, fatigue and emotional resolution.');
}
module.exports={renderCueSet,metrics,matchPair,wave,listenerPage};
if(require.main===module)main().catch(error=>{console.error(error);process.exitCode=1;});
