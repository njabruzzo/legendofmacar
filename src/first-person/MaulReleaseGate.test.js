'use strict';
const assert=require('node:assert/strict');
const {releaseViews,compareCoverage,diagnosticLines,neutralCoverage,neutralDiagnosticLines}=require('../../tools/maul-release-gate');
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

/* Diagnostics are a read-only rendering of the strict comparator result. */
{
  const before=fixture(),after=fixture();
  assert.deepEqual(diagnosticLines(compareCoverage(before,after)),[]);
  for(const report of [before,after])
    Object.assign(insetRow(report),{contact:0,peak:0,total:0});
  Object.assign(insetRow(after),{contact:1,peak:2,total:3});
  after.results['portrait-css'].profiles.steering[8].total++;
  const comparison=compareCoverage(before,after),snapshot=JSON.stringify(comparison);
  assert.equal(comparison.passed,false);
  assert.equal(comparison.regressions.length,4);
  assert.deepEqual(diagnosticLines(comparison),[
    'landscape-measured-inset reduced: 3 regressions (contact=1 peak=1 total=1; zero reference=3)',
    '  (216,135) contact: 0 -> 1 (+1)',
    '  (216,135) peak: 0 -> 2 (+2)',
    '  (216,135) total: 0 -> 3 (+3)',
    'portrait-css steering: 1 regressions (contact=0 peak=0 total=1; zero reference=0)',
    '  (184,316) total: 100 -> 101 (+1)'
  ]);
  assert.equal(JSON.stringify(comparison),snapshot);
  const all=fixture();
  for(const view of Object.values(all.results))for(const rows of Object.values(view.profiles))
    for(const row of rows)Object.assign(row,{contact:11,peak:21,total:101});
  const full=compareCoverage(fixture(),all),lines=diagnosticLines(full);
  assert.equal(full.regressions.length,324);
  assert.equal(lines.length,336);
  assert.equal(lines.filter(line=>line.startsWith('  (')).length,324);
}

/* The neutral counterfactual removes only the swing clock. No gate change. */
{
  const states=[{remaining:.37,time:.2,walk:.4,sway:-.2,quiet:false},
    {remaining:.2,time:.37,quiet:true}];
  const original=JSON.stringify(states),seen=[];
  const maul={timing:{duration:.57},pose:s=>{seen.push(s);return s;},draw:()=>true};
  const canvas=()=>{},marker={};
  const out=neutralCoverage(canvas,maul,views,(c,wrapped,v)=>{
    assert.equal(c,canvas);assert.equal(v,views);
    assert.equal(wrapped.draw,maul.draw);assert.equal(wrapped.timing,maul.timing);
    states.forEach(s=>wrapped.pose(s));
    return marker;
  });
  assert.equal(out,marker);
  assert.deepEqual(seen,states.map(s=>({...s,remaining:0})));
  assert.equal(JSON.stringify(states),original);
  const before=fixture(),after=fixture(),nBefore=fixture(),nAfter=fixture();
  Object.assign(insetRow(after),{contact:11,peak:21,total:101});
  Object.assign(insetRow(nBefore),{contact:0,peak:0,total:0});
  Object.assign(insetRow(nAfter),{contact:2,peak:2,total:230});
  const comparison=compareCoverage(before,after),snapshot=JSON.stringify(comparison);
  assert.equal(comparison.regressions.length,3);
  assert.deepEqual(neutralDiagnosticLines(comparison,before,after,nBefore,nAfter),[
    'Neutral probe landscape-measured-inset reduced (216,135) contact/peak/total: 0/0/0 -> 2/2/230; moving 10/20/100 -> 11/21/101'
  ]);
  assert.equal(JSON.stringify(comparison),snapshot);
  assert.equal(comparison.passed,false);
  nAfter.frames=114;
  assert.throws(()=>neutralDiagnosticLines(comparison,before,after,nBefore,nAfter),/Unmatched coverage protocol/);
}
console.log('Neutral diagnostics preserve motion settings and all fixed release comparisons');
