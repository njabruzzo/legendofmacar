'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {metrics,matchPair,wave,listenerPage}=require('../../tools/reunion-audition');
test('Blind comparison matches RMS without clipping or mutating either input',()=>{
  const a=Float32Array.from([0,.2,-.2,0]),b=Float32Array.from([0,.8,-.8,0]);
  const original=[Array.from(a),Array.from(b)],p=matchPair(a,b);
  assert.ok(Math.abs(p[0].after.rms-p[1].after.rms)<1e-7);
  assert.ok(p.every(x=>x.after.peak<=.850001));
  assert.ok(p[0].gain>p[1].gain);
  assert.deepEqual([Array.from(a),Array.from(b)],original);
  const transient=Float32Array.from({length:1000},(_,i)=>i===0?1:0);
  const limited=matchPair(transient,Float32Array.from(transient,s=>s*.1));
  assert.ok(limited.every(x=>x.after.peak<=.850001));
  assert.ok(Math.abs(limited[0].after.rms-limited[1].after.rms)<1e-7);
});
test('PCM export uses a mono 48 kHz 16-bit RIFF header and signed samples',()=>{
  const w=wave([0,.2,-.2,0]),d=new DataView(w.buffer);
  assert.equal(String.fromCharCode(...w.slice(0,4)),'RIFF');
  assert.equal(d.getUint32(4,true),44);
  assert.equal(d.getUint16(20,true),1);
  assert.equal(d.getUint16(22,true),1);
  assert.equal(d.getUint32(24,true),48000);
  assert.equal(d.getUint16(34,true),16);
  assert.equal(d.getUint32(40,true),8);
  assert.equal(d.getInt16(46,true),6553);
  assert.equal(d.getInt16(48,true),-6553);
});
test('Reject missing, silent, nonfinite, mismatched or clipped comparisons',()=>{
  assert.throws(()=>metrics([]));
  assert.throws(()=>metrics([0,0]));
  assert.throws(()=>metrics([NaN]));
  assert.throws(()=>matchPair([.2],[.2,.3]));
  assert.throws(()=>wave([1.01]));
});
test('Self-contained listener page preserves both blinded WAVs in order',()=>{
  const a=wave([0,.2,-.2,0]),b=wave([0,.4,-.4,0]);
  const html=listenerPage(a,b);
  const clips=[...html.matchAll(/src="data:audio\/wav;base64,([A-Za-z0-9+/=]+)"/g)];
  assert.equal(clips.length,2);
  assert.equal(clips[0][1],Buffer.from(a).toString('base64'));
  assert.equal(clips[1][1],Buffer.from(b).toString('base64'));
  assert.ok(html.indexOf('Version A')<html.indexOf('Version B'));
  assert.ok(!/key\.json|https?:\/\/|<link/i.test(html));
  assert.equal((html.match(/<audio controls/g)||[]).length,2);
});

test('Blind listener pauses the other clip when switching, preserving playback position',()=>{
  const html=listenerPage(wave([0,.2]),wave([0,.4]));
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,1);
  const makeClip=()=>({paused:true,currentTime:2,listeners:{},parentElement:{querySelector(){return {}; }},getAttribute(){return "";},addEventListener(event,fn){this.listeners[event]=fn;},pause(){this.paused=true;}});
  const a=makeClip(),b=makeClip();
  require('node:vm').runInNewContext(scripts[0][1],{document:{querySelectorAll(selector){assert.equal(selector,'audio');return [a,b];}}});
  a.paused=false;a.listeners.play();
  assert.equal(a.paused,false);assert.equal(b.paused,true);
  b.paused=false;b.listeners.play();
  assert.equal(a.paused,true);assert.equal(b.paused,false);assert.equal(a.currentTime,2);
  a.listeners.play(); // delayed event from an already paused clip must not interrupt B
  assert.equal(b.paused,false);
  a.paused=false;a.listeners.play();
  assert.equal(a.paused,false);assert.equal(b.paused,true);assert.equal(b.currentTime,2);
});

test('Listener exposes the embedded WAVs and a visible per-clip playback fallback',()=>{
  const waves=[wave([0,.2]),wave([0,.4])],html=listenerPage(...waves);
  const sources=[...html.matchAll(/src="(data:audio\/wav;base64,[A-Za-z0-9+/=]+)"/g)].map(m=>m[1]);
  assert.equal(sources.length,2);
  assert.equal((html.match(/data:audio\/wav;base64,/g)||[]).length,2);
  assert.ok(html.includes('download="Macar-Reunion-A.wav"'));
  assert.ok(html.includes('download="Macar-Reunion-B.wav"'));
  assert.equal((html.match(/role="status" hidden/g)||[]).length,2);
  const makeClip=(src,error=null)=>{
    const link={},status={hidden:true};
    return {link,status,error,listeners:{},parentElement:{querySelector(selector){return selector==='a'?link:status;}},
      getAttribute(name){assert.equal(name,'src');return src;},
      addEventListener(event,fn){this.listeners[event]=fn;}};
  };
  const a=makeClip(sources[0]),b=makeClip(sources[1],{code:4});
  require('node:vm').runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document:{querySelectorAll(){return [a,b];}}});
  assert.equal(a.link.href,sources[0]);assert.equal(b.link.href,sources[1]);
  assert.equal(a.status.hidden,true);assert.equal(b.status.hidden,false);
  a.listeners.error();assert.equal(a.status.hidden,false);
  a.listeners.loadedmetadata();assert.equal(a.status.hidden,true);assert.equal(b.status.hidden,false);
});
