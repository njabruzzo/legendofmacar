'use strict';
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {offset,stride}=require('./Underworld');

const g=fresh();
let corridors=0,samples=0,landings=0;
const near=(actual,expected,label)=>assert(Math.abs(actual-expected)<1e-8,
  label+': expected '+expected+', got '+actual);
for(let n=1;n<=10;n++){
  if(g.s.n!==n){
    g.floor.boss=true;
    g.floor.lever=true;
    g.travel(n);
    assert.equal(g.s.n,n);
  }
  const {areas,floorAt}=g.world;
  for(const a of areas){
    if(a.landing){
      const {x,y,r,h}=a.landing;
      for(let px=x-r+.01;px<=a.x+a.size;px+=.1){
        for(const dy of [-.5,0,.5]){
          near(floorAt(px,y+dy),a.z+h*Math.min(1,Math.max(0,(a.x-1.65-px)/.88)),
            'Floor '+n+' stair landing');
          landings++;
        }
      }
    }
    for(const d of a.ports){
      const b=areas[a.exits[d]];
      if(b.ix<a.ix)continue;
      const length=stride-a.size-b.size;
      // Match Stonework's linear corridor grade, across both cell halves.
      // Sample lateral positions including the stair landing's y band.
      for(const u of [-1.4,-1.25,-1,-.5,0,.5,1,1.25,1.4]){
        for(let j=0;j<=100;j++){
          const p=offset(a,d,u,a.size+length*j/100);
          near(floorAt(p.x,p.y),a.z+(b.z-a.z)*j/100,
            'Floor '+n+' corridor '+a.ix+' to '+b.ix+' at '+p.x+','+p.y);
          samples++;
        }
        // Cross the nearest-cell boundary at millimetre resolution.
        const left=offset(a,d,u,stride/2-.001),right=offset(a,d,u,stride/2+.001);
        near(floorAt(right.x,right.y)-floorAt(left.x,left.y),
          (b.z-a.z)*.002/length,'Floor '+n+' corridor seam');
      }
      corridors++;
    }
  }
}
assert(corridors>=170&&samples>160000&&landings>2500,'Cover campaign routes and landings');
console.log('Stair corridor grade:',corridors,'corridors,',samples,'samples,',landings,'landing samples');
