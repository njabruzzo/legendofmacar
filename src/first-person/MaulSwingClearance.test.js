'use strict';
const assert=require('node:assert/strict');
const {pose,timing,forearm,upperArmMesh,forearmMesh}=require('./Maul');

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
