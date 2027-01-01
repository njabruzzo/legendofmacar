const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'View.js'),'utf8');

function run(source){
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const arcStart=source.indexOf('    function attackEffectRecovery(');
  const arcFallback=source.indexOf('    function swingArc(');
  const arcEnd=source.indexOf('    function soul(',arcFallback);
  assert.ok(arcFallback>=0&&arcEnd>arcFallback);
  const arcSource=source.slice(arcStart>=0?arcStart:arcFallback,arcEnd);
  const burstStart=source.indexOf('      const effectRecovery=attackEffectRecovery(m);');
  const burstFallback=source.indexOf('      if(m.recovery&&!m.casting&&!quiet){');
  const burstEnd=source.indexOf('      if(hit&&!quiet){',burstStart>=0?burstStart:burstFallback);
  assert.ok(burstEnd>0&&(burstStart>=0||burstFallback>=0));
  const burstSource=source.slice(burstStart>=0?burstStart:burstFallback,burstEnd);
  const arc=new Function('quiet','clamp','card',arcSource+'\nreturn swingArc;');
  const burst=new Function('m','quiet','clamp','card','quad','contacts','modeled','cs','sn','follow',
    arcSource+'\n'+burstSource);
  function sample(m,quiet){
    const ribbon=[],sparks=[];
    arc(quiet,clamp,(...a)=>ribbon.push(a))(m,0);
    burst(m,quiet,clamp,(...a)=>sparks.push(a),(...a)=>sparks.push(a),
      new Map([[m,{x:0,y:0,z:1,hit:1}]]),false,1,0,0);
    return {ribbon,sparks};
  }
  let samples=0;
  for(const quiet of [false,true])for(const [attack,outcome] of [['Slam','dodge'],['Sweep','parry']]){
    const base={attack,outcome,x:0,y:0,size:1.95,hits:1,wind:0};
    for(let ms=0;ms<1600;ms+=20){
      const ordinary=sample({...base,recovery:Math.max(0,.46-ms/1000)},quiet);
      const duel=sample({...base,chapelDuel:true,recovery:1.6-ms/1000,counterWindow:1.6-ms/1000},quiet);
      assert.equal(duel.ribbon.length,ordinary.ribbon.length,'ribbon at '+attack+' '+ms);
      assert.equal(duel.sparks.length,ordinary.sparks.length,'sparks at '+attack+' '+ms);
      samples++;
    }
    const end=sample({...base,chapelDuel:true,recovery:0,counterWindow:0},quiet);
    assert.equal(end.ribbon.length+end.sparks.length,0,'no effect after opening');
  }
  return samples;
}
console.log('Chapel duel contact effect samples:',run(source));
