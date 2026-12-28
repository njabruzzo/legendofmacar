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
const peakBudget=[1,3,8,25,38,52,80,94,104];
const totalBudget=[1,10,50,360,700,925,2050,2400,3000];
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
const movingPeakBudget=[23,24,26,34,38,37,45,46,47,45];
const movingTotalBudget=[169,163,175,340,352,375,677,684,786,655];
movingPeakBudget.forEach((limit,i)=>{
  assert(movingPeak[i]<=limit,'Full silhouette peak overlap at sample '+i);
  assert(movingTotal[i]<=movingTotalBudget[i],'Full silhouette cumulative overlap at sample '+i);
});
console.log('Moving silhouette proxy peak '+movingPeak.join('/')+'; cumulative '+movingTotal.join('/'));
