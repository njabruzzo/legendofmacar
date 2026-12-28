'use strict';
const assert=require('node:assert/strict');
const {releaseViews,compareCoverage}=require('../../tools/maul-release-gate');
const views=releaseViews();
assert.equal(views.length,4);
assert.equal(views[1].placement[1],-28.875);
assert.equal(views[2].source.kind,'css-derived');
const fixture=()=>({protocol:'native-isolated-alpha-v1',radius:16,threshold:128,stepMs:5,frames:115,contactMs:200,
  results:Object.fromEntries(views.map(({name,width,height,placement})=>{
    const targets=[0,16,32].flatMap(dy=>[-24,0,24].map(dx=>[width/2+dx,height/2+dy]));
    return [name,{viewport:[width,height],placement:[...placement],targets,
      profiles:Object.fromEntries(['steady','steering','reduced'].map(p=>[p,targets.map(([x,y])=>
        ({x,y,samples:797,contact:10,peak:20,total:100}))]))}];
  }))});
const a=fixture(),b=fixture();
assert.deepEqual(compareCoverage(a,b),{passed:true,comparisons:324,regressions:[]});
const right=b.results['landscape-measured-inset'].profiles.reduced[8];
right.contact=11;right.total=99;
b.results['landscape-measured-zero'].profiles.steady[0].total=99;
const result=compareCoverage(a,b);
assert.equal(result.passed,false);
assert.equal(result.regressions.length,1);
assert.deepEqual(result.regressions[0],{view:'landscape-measured-inset',profile:'reduced',
  target:[264,167],metric:'contact',reference:10,candidate:11,delta:1});
right.contact=10;assert.equal(compareCoverage(a,b).passed,true);
right.samples=796;assert.throws(()=>compareCoverage(a,b),/Unmatched target/);
right.samples=797; b.results['landscape-measured-zero'].placement[0]++;
assert.throws(()=>compareCoverage(a,b),/Unmatched.*placement/);
b.results['landscape-measured-zero'].placement[0]--;
b.frames=114;assert.throws(()=>compareCoverage(a,b),/Unmatched coverage protocol/);
console.log('Release comparison: 324 matched budgets; single lateral contact regression rejected');

/* Matched but incomplete or impossible reports must never promote a rig. */
const rejectBoth=(mutate,reason)=>{
  const before=fixture(),after=fixture();
  mutate(before);mutate(after);
  assert.throws(()=>compareCoverage(before,after),reason);
};
rejectBoth(r=>{delete r.results['portrait-css'];},/Unmatched coverage views/);
rejectBoth(r=>{r.frames=114;},/Unmatched coverage protocol/);
rejectBoth(r=>{delete r.results['landscape-measured-inset'].profiles.reduced;},/Unmatched coverage profiles/);
rejectBoth(r=>{r.results['landscape-measured-inset'].placement[0]++;},/Unmatched.*placement/);
rejectBoth(r=>{r.results['landscape-measured-inset'].targets[0][0]++;},/Unmatched.*targets/);
rejectBoth(r=>{r.results['landscape-measured-inset'].profiles.reduced[0].samples=796;},/Unmatched target/);
rejectBoth(r=>{r.results['landscape-measured-inset'].profiles.reduced[0].peak=798;},/Impossible coverage counts/);
rejectBoth(r=>{r.results['landscape-measured-inset'].profiles.reduced[0].contact=21;},/Impossible coverage counts/);
rejectBoth(r=>{r.results['landscape-measured-inset'].profiles.reduced[0].total=2301;},/Impossible coverage counts/);
console.log('Nine malformed matching evidence cases rejected');

const insetRow=r=>r.results['landscape-measured-inset'].profiles.reduced[0];
for(const total of [20,2300])rejectBoth(r=>{insetRow(r).total=total;},/Impossible coverage counts/);
for(const [contact,peak,total] of [[10,20,30],[10,20,2290],[20,20,20],[20,20,2300],[0,20,20],[0,20,2280],[0,0,0]]){
  const left=fixture(),right=fixture();
  for(const report of [left,right])Object.assign(insetRow(report),{contact,peak,total});
  assert.deepEqual(compareCoverage(left,right),{passed:true,comparisons:324,regressions:[]});
}
console.log('Contact-aware bounds: two impossible totals rejected; seven valid boundaries accepted');
