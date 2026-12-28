'use strict';
const assert=require('node:assert/strict');
const {signal}=require('./Score');

// Keep the original note identity and single-voice budget, while giving
// the reunion phrase a distinct plucked-string timbre from the stone knock.
for(const brother of [1,2,3,4])for(const complete of [false,true]){
  const voices=[];
  const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
  function node(){return {type:'sine',frequency:param,gain:param,connect(dest){return dest;},start(){},stop(){},disconnect(){}};}
  const ctx={currentTime:2,createOscillator(){const voice=node();voices.push(voice);return voice;},createGain:node};
  signal(ctx,node(),brother,0,1,complete);
  assert.equal(voices.length,complete?4:3);
  assert.ok(voices.every(voice=>voice.type==='triangle'),'Reunion answer uses the string timbre');
  voices.length=0;
  signal(ctx,node(),0,0,1);
  assert.equal(voices.length,9);
  assert.ok(voices.every(voice=>voice.type==='sine'),'Stone knock retains its original timbre');
}
console.log('Reunion timbre, voice budget and stone knock passed.');
