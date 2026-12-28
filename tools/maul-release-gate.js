'use strict';
// Compare against a separately verified deployed release, not the stacked PR parent.
const {targetCoverage,combatPlacement}=require('./maul-motion-review');
const profiles=['steady','steering','reduced'],metrics=['contact','peak','total'];
function releaseViews(){
  return [
    {name:'landscape-measured-zero',width:480,height:270,placement:[61.805,3.647,356.391,267.281],
      source:{kind:'software-browser-measured',revision:'32638361425b42d3049bb0f9d90d5721c0c1b032',evidence:'8147223851'}},
    {name:'landscape-measured-inset',width:480,height:270,placement:[40.75,-28.875,398.5,298.875],
      source:{kind:'held-css-software-browser-measured',revision:'ff74165277245f60ebe2c76528343c79578a7125',evidence:'8147223851'}},
    {name:'landscape-css-640',width:640,height:300,placement:combatPlacement(640,300),
      source:{kind:'css-derived',safeBottom:0}},
    {name:'portrait-css',width:320,height:568,placement:combatPlacement(320,568),
      source:{kind:'css-derived',safeBottom:0}}
  ];
}
// No improvement in another target can mask a regression in this target.
function compareCoverage(reference,candidate){
  for(const key of ['protocol','radius','threshold','stepMs','frames','contactMs']){
    if(reference[key]!==candidate[key])throw new Error('Unmatched coverage protocol: '+key);
  }
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  if(!equal(Object.keys(reference.results),Object.keys(candidate.results)))
    throw new Error('Unmatched coverage views');
  const regressions=[];
  let comparisons=0;
  for(const [name,a] of Object.entries(reference.results)){
    const b=candidate.results[name];
    for(const key of ['viewport','placement','targets']){
      if(!equal(a[key],b[key]))throw new Error('Unmatched '+name+' '+key);
    }
    for(const profile of profiles){
      const before=a.profiles[profile],after=b.profiles[profile];
      if(!before||!after||before.length!==9||after.length!==9)
        throw new Error('Missing coverage targets: '+name+' '+profile);
      before.forEach((row,i)=>{
        const next=after[i];
        if(row.x!==next.x||row.y!==next.y||row.samples!==next.samples||row.samples<=0)
          throw new Error('Unmatched target: '+name+' '+profile+' '+i);
        for(const metric of metrics){
          const prior=row[metric],value=next[metric];
          if(!Number.isSafeInteger(prior)||!Number.isSafeInteger(value)||prior<0||value<0)
            throw new Error('Invalid coverage metric: '+metric);
          comparisons++;
          if(value>prior)regressions.push({view:name,profile,target:[row.x,row.y],metric,
            reference:prior,candidate:value,delta:value-prior});
        }
      });
    }
  }
  if(!comparisons)throw new Error('No coverage comparisons');
  return {passed:regressions.length===0,comparisons,regressions};
}
function main(){
  const fs=require('node:fs'),path=require('node:path'),{cleanRevision}=require('./gauntlet');
  const {createCanvas}=require('@napi-rs/canvas');
  const [referenceRoot,candidateRoot,output]=process.argv.slice(2);
  if(!referenceRoot||!candidateRoot||!output)throw new Error('Expected reference checkout, candidate checkout, report path');
  const roots=[referenceRoot,candidateRoot].map(p=>path.resolve(p));
  const shas=roots.map(cleanRevision);
  const views=releaseViews();
  const [reference,candidate]=roots.map(root=>targetCoverage(createCanvas,
    require(path.join(root,'src/first-person/Maul.js')),views));
  roots.forEach((root,i)=>{if(cleanRevision(root)!==shas[i])throw new Error('Checkout changed');});
  const comparison=compareCoverage(reference,candidate);
  fs.writeFileSync(output,JSON.stringify({referenceSha:shas[0],candidateSha:shas[1],
    reference,candidate,...comparison},null,2));
  console.log('Release visibility: '+comparison.comparisons+' comparisons, '+comparison.regressions.length+' regressions');
  if(!comparison.passed)process.exitCode=1;
}
module.exports={releaseViews,compareCoverage};
if(require.main===module)main();
