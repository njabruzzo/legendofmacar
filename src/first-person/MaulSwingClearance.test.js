'use strict';
const assert=require('node:assert/strict');
const {pose,timing,forearm,upperArmMesh,forearmMesh,gripAnatomy}=require('./Maul');

// Coarse authored-space sleeve/bracer coverage, not composited pixels.
// Nine target centres cover both lateral offsets as well as vertical aim.
// Do not trade a clearer center for extra sleeve coverage to either side.
function contains(x,y,polygon){
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [a,b]=polygon[i],[c,d]=polygon[j];
    if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
  }
  return inside;
}
function armPolygons(rig){
  return rig.grips.flatMap((hand,i)=>{
    const left=i===0,arm=forearm(hand,left);
    const end=arm.length*.64,c=Math.cos(arm.angle),s=Math.sin(arm.angle);
    const plate=[[-35,32],[35,32],[56,end],[0,end+17],[-56,end]]
      .map(([x,y])=>[hand.x+x*c-y*s,hand.y+x*s+y*c]);
    return [plate,...[upperArmMesh(arm.elbow,left),forearmMesh(hand,arm.elbow)]
      .flatMap(mesh=>mesh.faces.map(face=>face.points))];
  });
}
const centres=[480,520,560].flatMap(y=>[560,640,720].map(x=>[x,y]));
const peak=centres.map(()=>0),total=centres.map(()=>0);
for(let ms=0;ms<=570;ms+=5){
  const polygons=armPolygons(pose({remaining:timing.duration-ms/1000}));
  centres.forEach(([x,y],i)=>{
    let covered=0;
    for(let dx=-48;dx<=48;dx+=8)for(let dy=-48;dy<=48;dy+=8){
      if(dx*dx+dy*dy<=48*48&&polygons.some(p=>contains(x+dx,y+dy,p)))covered++;
    }
    peak[i]=Math.max(peak[i],covered);
    total[i]+=covered;
  });
}
const peakBudget=[1,3,4,12,20,38,55,70,95];
const totalBudget=[1,10,20,100,290,650,1100,1700,2700];
centres.forEach(([x,y],i)=>{
  assert(peak[i]<=peakBudget[i], 'Peak projected arm overlap at '+x+','+y+': '+peak[i]);
  assert(total[i]<=totalBudget[i], 'Cumulative projected arm overlap at '+x+','+y+': '+total[i]);
});
console.log('Swing geometry overlap peak '+peak.join('/')+'; cumulative '+total.join('/'));

// The leading elbow tucks independently of the rigid shaft. The rear
// arm retains its existing impact bend; other pose families stay unchanged.
const contact=pose({remaining:timing.duration-timing.contact});
assert(contact.grips[0].leadTuck>0);
assert.equal(contact.grips[1].leadTuck,undefined);
for(const state of [{},{quiet:true,remaining:.37},{blocking:1,remaining:.37},
  {casting:true,remaining:.37},{digging:.2}]){
  assert(pose(state).grips.every(hand=>hand.leadTuck===undefined));
}

// Include the weapon and hand silhouettes in a coarse moving-target proxy.
// These polygons approximate painted ink: they do not model antialiasing,
// rounded skin corners, stroke widths or occlusion by game UI.
function weaponAndHands(rig){
  const c=Math.cos(rig.angle),s=Math.sin(rig.angle);
  const transform=p=>p.map(([x,y])=>[rig.x+x*c-y*s,rig.y+x*s+y*c]);
  const parts=[
    transform([[-113,-420],[-81,-455],[109,-455],[127,-432],[127,-375],[107,-356],[-101,-356],[-113,-374]]),
    transform([[-16,-399],[16,-399],[16,10],[-16,10]])
  ];
  const palm=[[-34,-14],[-26,-29],[2,-32],[22,-23],[25,13],[17,28],[-15,32],[-34,19],[-38,2]];
  const thumb=[[-34,17],[-40,-3],[-34,-21],[-23,-33],[-12,-32],[-3,-25],[3,-19],[0,-13],[-9,-10],[-17,-12],[-22,1],[-23,11]];
  rig.grips.forEach((hand,i)=>{
    const {heel,fingers}=gripAnatomy(rig,i);
    for(const p of [heel,...fingers,palm,thumb]){
      parts.push(transform(p.map(([x,y])=>[x*(i===0?1:-1),y+(i===0?-215:-100)])));
    }
  });
  return parts;
}
const movingPeak=Array(10).fill(0),movingTotal=Array(10).fill(0);
for(let ms=0;ms<=570;ms+=10){
  const rig=pose({remaining:timing.duration-ms/1000,time:ms/1000,
    walk:Math.sin(.012*ms),sway:Math.cos(.012*ms)});
  const polygons=[...armPolygons(rig),...weaponAndHands(rig)].map(p=>({
    p,minX:Math.min(...p.map(v=>v[0])),maxX:Math.max(...p.map(v=>v[0])),
    minY:Math.min(...p.map(v=>v[1])),maxY:Math.max(...p.map(v=>v[1]))
  }));
  [...centres,[640-.4*(ms-200),560]].forEach(([x,y],i)=>{
    let covered=0;
    for(let dx=-48;dx<=48;dx+=12)for(let dy=-48;dy<=48;dy+=12){
      if(dx*dx+dy*dy>48*48)continue;
      const px=x+dx,py=y+dy;
      if(polygons.some(({p,minX,maxX,minY,maxY})=>
        px>=minX&&px<=maxX&&py>=minY&&py<=maxY&&contains(px,py,p)))covered++;
    }
    movingPeak[i]=Math.max(movingPeak[i],covered);
    movingTotal[i]+=covered;
  });
}
const movingPeakBudget=[23,24,26,34,34,36,44,45,45,43];
const movingTotalBudget=[169,163,175,300,300,340,500,550,740,520];
movingPeakBudget.forEach((limit,i)=>{
  assert(movingPeak[i]<=limit,'Full silhouette peak overlap at sample '+i);
  assert(movingTotal[i]<=movingTotalBudget[i],'Full silhouette cumulative overlap at sample '+i);
});
console.log('Moving silhouette proxy peak '+movingPeak.join('/')+'; cumulative '+movingTotal.join('/'));


// Isolated projected sleeve/plate samples in the two recorded 480x270
// comparison rectangles. These are geometry probes, not native alpha
// samples, live HUD visibility or physical-device signoff. The fixed
// release-coverage raster gate remains separate and unchanged.
{
  const {limbOutline,swingProjection,swingArms}=require('./Maul');
  const views=[
    {placement:[61.805,3.647,356.391],budget:[0,0,0,0,0,0,0,0,550]},
    {placement:[40.75,-28.875,398.5],budget:[0,0,0,0,0,0,0,0,1550]}
  ];
  const targets=[0,16,32].flatMap(dy=>[-24,0,24].map(dx=>[240+dx,135+dy]));
  const targetSamples=step=>views.map(({placement:[ox,oy,w]})=>targets.map(([x,y])=>{
    const points=[];
    for(let dx=-16;dx<=16;dx+=step)for(let dy=-16;dy<=16;dy+=step)
      if(dx*dx+dy*dy<=256)points.push([(x+dx-ox)*1280/w,(y+dy-oy)*1280/w]);
    return points;
  }));
  const projectedPolygons=arms=>arms.flatMap(({target,arm},i)=>{
    const upper=upperArmMesh(arm.elbow,i===0,false),lower=forearmMesh(target,arm.elbow,false);
    const end=arm.length*.64,c=Math.cos(arm.angle),s=Math.sin(arm.angle);
    const plate=[[-35,32],[35,32],[56,end],[0,end+17],[-56,end]]
      .map(([x,y])=>[target.x+x*c-y*s,target.y+x*s+y*c]);
    return [plate,...(upper.outline??limbOutline(upper.faces)),...(lower.outline??limbOutline(lower.faces))];
  });
  const samples=targetSamples(4);
  const counts=views.map(()=>Array(9).fill(0));
  const peaks=views.map(()=>Array(9).fill(0));
  for(let ms=0;ms<=570;ms+=5){
    const rig=pose({remaining:Math.max(0,timing.duration-ms/1000),quiet:true,time:ms/1000});
    const projection=swingProjection(rig);
    assert.equal(projection.scale,1,'No quiet weapon sweep added');
    const arms=swingArms(rig,projection);
    const polygons=projectedPolygons(arms);
    for(let v=0;v<views.length;v++)for(let i=0;i<targets.length;i++){
      const covered=samples[v][i].filter(([x,y])=>polygons.some(p=>contains(x,y,p))).length;
      counts[v][i]+=covered;
      peaks[v][i]=Math.max(peaks[v][i],covered);
    }
  }
  const peakBudget=[[0,0,0,0,0,0,0,0,7],[0,0,0,0,0,0,0,0,14]];
  for(let v=0;v<views.length;v++)for(let i=0;i<targets.length;i++){
    assert(counts[v][i]<=views[v].budget[i],'Quiet projected overlap view '+v+' target '+i+': '+counts[v][i]);
    assert(peaks[v][i]<=peakBudget[v][i],'Quiet projected peak view '+v+' target '+i+': '+peaks[v][i]);
  }
  console.log('Quiet projected sleeve and plate totals '+counts.map(row=>row.join('/')).join('; '));
  // Single-pixel lattice at the measured inset's lower-right disc. The
  // coarser grid missed residual sleeve and plate coverage here. These
  // are projected polygons, not antialiased canvas alpha; the independent
  // native raster comparator still requires zero against a zero reference.
  const fineSamples=targetSamples(1)[1][8];
  let fineTotal=0,finePeak=0;
  for(let ms=0;ms<=570;ms+=5){
    const rig=pose({quiet:true,time:ms/1000,remaining:Math.max(0,timing.duration-ms/1000)});
    const polygons=projectedPolygons(swingArms(rig,swingProjection(rig)));
    const covered=fineSamples.filter(([x,y])=>polygons.some(p=>contains(x,y,p))).length;
    fineTotal+=covered;
    finePeak=Math.max(finePeak,covered);
  }
  assert(fineTotal<=550,'Fine quiet sleeve overlap total: '+fineTotal);
  assert(finePeak<=15,'Fine quiet sleeve overlap peak: '+finePeak);
  assert.equal(fineTotal,0,'Quiet carry must clear every fine projected lower-right sample');
  assert.equal(finePeak,0,'Quiet carry must clear the fine peak too');
  console.log('Fine quiet sleeve and plate total '+fineTotal+'; peak '+finePeak);
  // Normal-motion leading elbow tuck: keep both measured views clear
  // during steady and steering attacks. Coarse samples are not pixels;
  // retain the independent fixed-reference raster gate unchanged.
  const normalSamples=targetSamples(8);
  const totalBudget=[0,0,0,0,0,36,22,85,185,0,0,13,10,39,146,91,249,338,
    0,0,0,0,0,30,19,81,176,0,0,12,7,37,142,82,244,332];
  const peakBudgetNormal=[0,0,0,0,0,2,3,4,9,0,0,2,2,3,8,8,9,13,
    0,0,0,0,0,2,3,4,9,0,0,2,1,3,8,7,10,13];
  const totals=Array(36).fill(0),maximum=totals.slice();
  for(const steering of [false,true])for(let ms=0;ms<=570;ms+=10){
    const rig=pose({remaining:Math.max(0,timing.duration-ms/1000),time:ms/1000,
      ...(steering?{walk:Math.sin(.012*ms),sway:Math.cos(.012*ms)}:{})});
    const polygons=projectedPolygons(swingArms(rig,swingProjection(rig)));
    for(let v=0;v<views.length;v++)for(let i=0;i<targets.length;i++){
      const j=(steering?18:0)+v*9+i;
      const covered=normalSamples[v][i].filter(([x,y])=>polygons.some(p=>contains(x,y,p))).length;
      totals[j]+=covered;maximum[j]=Math.max(maximum[j],covered);
    }
  }
  for(let j=0;j<totals.length;j++){
    assert(totals[j]<=totalBudget[j],'Normal projected sleeve total '+j+': '+totals[j]);
    assert(maximum[j]<=peakBudgetNormal[j],'Normal projected sleeve peak '+j+': '+maximum[j]);
  }
  const normalTotal=totals.reduce((a,b)=>a+b,0);
  assert(normalTotal<=1440,'Normal projected sleeve and plate total: '+normalTotal);
  console.log('Normal projected sleeve and plate total: '+normalTotal);


  // Full quiet silhouette (shaft, head, hands and limbs) on the recorded
  // compact layouts. This coarse proxy is separate from native alpha QA.
  const fullSamples=targetSamples(4);
  for(const neutral of [true,false]){
    const totals=views.map(()=>Array(9).fill(0)),peaks=views.map(()=>Array(9).fill(0));
    for(let ms=0;ms<=570;ms+=10){
      const rig=pose({quiet:true,time:ms/1000,remaining:neutral?0:Math.max(0,timing.duration-ms/1000)});
      const projection=swingProjection(rig);
      assert.equal(projection.scale,1);
      const polygons=[...projectedPolygons(swingArms(rig,projection)),...weaponAndHands(rig)];
      for(let v=0;v<views.length;v++)for(let i=0;i<targets.length;i++){
        const n=fullSamples[v][i].filter(([x,y])=>polygons.some(p=>contains(x,y,p))).length;
        totals[v][i]+=n;peaks[v][i]=Math.max(peaks[v][i],n);
      }
    }
    for(let v=0;v<views.length;v++)for(let i=0;i<targets.length;i++){
      const lowerRight=v===1&&i===8;
      assert(totals[v][i]<=(lowerRight?(neutral?0:50):0),'Full quiet silhouette '+neutral+' view '+v+' target '+i+': '+totals[v][i]);
      assert(peaks[v][i]<=(lowerRight?(neutral?0:5):0),'Full quiet peak '+neutral+' view '+v+' target '+i+': '+peaks[v][i]);
    }
    // The deeper quiet elbow must clear the sampled lower-right disc too.
    assert.equal(totals[1][8],0,'Quiet full silhouette overlaps measured inset lower-right target');
    console.log('Full quiet silhouette '+(neutral?'neutral':'moving')+': '+totals.map(r=>r.join('/')).join('; '));
  }

}
