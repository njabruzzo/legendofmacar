'use strict';
// Compare against a separately verified deployed release, not the stacked PR parent.
const {targetCoverage,combatPlacement,targetAlpha}=require('./maul-motion-review');
const profiles=['steady','steering','reduced'],metrics=['contact','peak','total'];
const protocol=Object.freeze({protocol:'native-isolated-alpha-v1',radius:16,threshold:128,stepMs:5,frames:115,contactMs:200});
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
  for(const [key,value] of Object.entries(protocol)){
    if(reference[key]!==value||candidate[key]!==value)throw new Error('Unmatched coverage protocol: '+key);
  }
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const expectedViews=releaseViews();
  const names=expectedViews.map(view=>view.name);
  if(!equal(Object.keys(reference.results),names)||!equal(Object.keys(candidate.results),names))
    throw new Error('Unmatched coverage views');
  // All configured discs have integer centres and lie inside the viewport.
  // Count their exact lattice samples, rather than accepting a pair of
  // identically truncated reports as complete evidence.
  let discSamples=0;
  for(let y=-protocol.radius;y<=protocol.radius;y++)for(let x=-protocol.radius;x<=protocol.radius;x++)
    if(x*x+y*y<=protocol.radius*protocol.radius)discSamples++;
  const regressions=[];
  let comparisons=0;
  for(const {name,width,height,placement} of expectedViews){
    const a=reference.results[name],b=candidate.results[name];
    const targets=[0,16,32].flatMap(dy=>[-24,0,24].map(dx=>[width/2+dx,height/2+dy]));
    const expected={viewport:[width,height],placement,targets};
    for(const key of ['viewport','placement','targets']){
      if(!equal(a[key],expected[key])||!equal(b[key],expected[key]))throw new Error('Unmatched '+name+' '+key);
    }
    if(!equal(Object.keys(a.profiles),profiles)||!equal(Object.keys(b.profiles),profiles))
      throw new Error('Unmatched coverage profiles: '+name);
    for(const profile of profiles){
      const before=a.profiles[profile],after=b.profiles[profile];
      if(!before||!after||before.length!==9||after.length!==9)
        throw new Error('Missing coverage targets: '+name+' '+profile);
      before.forEach((row,i)=>{
        const next=after[i];
        const [x,y]=targets[i];
        if([row,next].some(r=>r.x!==x||r.y!==y||r.samples!==discSamples))
          throw new Error('Unmatched target: '+name+' '+profile+' '+i);
        for(const r of [row,next]){
          // Contact is one sampled frame. A higher peak must occur on a
          // different frame; all other frames can contribute at most peak.
          const minTotal=r.peak+(r.contact<r.peak?r.contact:0);
          const maxTotal=(protocol.frames-1)*r.peak+r.contact;
          if(r.contact>r.peak||r.peak>discSamples||r.total<minTotal||r.total>maxTotal)
            throw new Error('Impossible coverage counts: '+name+' '+profile+' '+i);
        }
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
// Print the complete failing cell coordinates in CI, even when the
// curator artifact is not retrievable. The fixed reference is already public;
// do not expose the randomized A/B review mapping or change the gate.
function diagnosticLines(comparison){
  const lines=[];
  for(const {name} of releaseViews())for(const profile of profiles){
    const rows=comparison.regressions.filter(r=>r.view===name&&r.profile===profile);
    if(!rows.length)continue;
    const counts=metrics.map(metric=>metric+'='+rows.filter(r=>r.metric===metric).length).join(' ');
    const zero=rows.filter(r=>r.reference===0).length;
    lines.push(name+' '+profile+': '+rows.length+' regressions ('+counts+'; zero reference='+zero+')');
    for(const {target,metric,reference,candidate,delta} of rows)
      lines.push('  ('+target.join(',')+') '+metric+': '+reference+' -> '+candidate+' (+'+delta+')');
  }
  return lines;
}
// Counterfactual: preserve viewport, clock, sway and motion preference, but
// remove only the strike timer. This is a diagnostic, not an additive
// decomposition of ink and never a substitute for the release comparator.
function neutralCoverage(createCanvas,maul,views,measure=targetCoverage){
  return measure(createCanvas,{...maul,pose:state=>maul.pose({...state,remaining:0})},views);
}
function neutralDiagnosticLines(comparison,reference,candidate,neutralReference,neutralCandidate){
  // Check completeness against the same protocol, without using the
  // counterfactual result to approve or reject the actual moving poses.
  compareCoverage(neutralReference,neutralCandidate);
  const lines=[],seen=new Set();
  for(const {view,profile,target} of comparison.regressions){
    const key=JSON.stringify([view,profile,target]);
    if(seen.has(key))continue;
    seen.add(key);
    const row=report=>report.results[view].profiles[profile].find(
      r=>r.x===target[0]&&r.y===target[1]);
    const format=r=>[r.contact,r.peak,r.total].join('/');
    lines.push('Neutral probe '+view+' '+profile+' ('+target.join(',')+') contact/peak/total: '+
      format(row(neutralReference))+' -> '+format(row(neutralCandidate))+
      '; moving '+format(row(reference))+' -> '+format(row(candidate)));
  }
  return lines;
}
// A bounded cumulative paint probe on the exact measured inset. The arm,
// weapon and fist rows are not disjoint masks: later paint may overlap
// earlier paint. No component is hidden and the comparator is unchanged.
function paintStageProbe(createCanvas,maul){
  const view=releaseViews().find(v=>v.name==='landscape-measured-inset');
  const hand=createCanvas(1280,960),canvas=createCanvas(view.width,view.height);
  const ctx=canvas.getContext('2d'),rows=[];
  for(const profile of profiles)for(const ms of [0,120,200,280,400,570]){
    const state={time:ms/1000,remaining:Math.max(0,maul.timing.duration-ms/1000),
      ...(profile==='reduced'?{quiet:true}:profile==='steering'?{walk:Math.sin(.012*ms),sway:Math.cos(.012*ms)}:{})};
    const stages={};
    const read=()=>{
      ctx.clearRect(0,0,view.width,view.height);
      ctx.drawImage(hand,...view.placement);
      return targetAlpha(ctx.getImageData(0,0,view.width,view.height),264,167,16).covered;
    };
    if(!maul.draw(hand,maul.pose(state),(stage)=>{stages[stage]=read();}))
      throw new Error('Paint stage probe failed to draw');
    const final=read();
    if(stages.fists!==final)throw new Error('Paint stage probe did not match completed composite');
    rows.push({profile,ms,stages,final});
  }
  return rows;
}
function main(){
  const fs=require('node:fs'),path=require('node:path'),{cleanRevision}=require('./gauntlet');
  const {createCanvas}=require('@napi-rs/canvas');
  const [referenceRoot,candidateRoot,output]=process.argv.slice(2);
  if(!referenceRoot||!candidateRoot||!output)throw new Error('Expected reference checkout, candidate checkout, report path');
  const roots=[referenceRoot,candidateRoot].map(p=>path.resolve(p));
  const shas=roots.map(cleanRevision);
  const views=releaseViews();
  const mauls=roots.map(root=>require(path.join(root,'src/first-person/Maul.js')));
  const [reference,candidate]=mauls.map(maul=>targetCoverage(createCanvas,maul,views));
  const comparison=compareCoverage(reference,candidate);
  // Do not repeat the expensive neutral render for a passing gate.
  const neutral=comparison.passed?null:mauls.map(maul=>neutralCoverage(createCanvas,maul,views));
  roots.forEach((root,i)=>{if(cleanRevision(root)!==shas[i])throw new Error('Checkout changed');});
  fs.writeFileSync(output,JSON.stringify({referenceSha:shas[0],candidateSha:shas[1],
    reference,candidate,...comparison,neutral:neutral&&{reference:neutral[0],candidate:neutral[1]}},null,2));
  console.log('Release visibility: '+comparison.comparisons+' comparisons, '+comparison.regressions.length+' regressions');
  for(const line of diagnosticLines(comparison))console.log(line);
  if(neutral)for(const line of neutralDiagnosticLines(comparison,reference,candidate,...neutral))console.log(line);
  if(!comparison.passed){
    // Preserve failing exit status even if diagnostics themselves fail.
    process.exitCode=1;
    for(const row of paintStageProbe(createCanvas,mauls[1]))
      console.log('Cumulative candidate ink '+JSON.stringify(row));
  }
}
module.exports={releaseViews,compareCoverage,diagnosticLines,neutralCoverage,neutralDiagnosticLines,paintStageProbe};
if(require.main===module)main();
