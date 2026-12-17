'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const start=source.indexOf('function companionOpacity(');
const body=source.slice(start,source.indexOf('function digSite(',start));
const opacity=new Function('dist','clamp',body+';return companionOpacity')(
  (a,b)=>Math.hypot(a.x-b.x,a.y-b.y),(v,min,max)=>Math.min(max,Math.max(min,v)));
const p={x:32,y:66.4};
const actor=(side,depth)=>({x:p.x+side,y:p.y-depth,hp:12});
const sample=(side,depth,mobs,clear=true)=>opacity(depth,side,{p,mobs,world:{clear:()=>clear}},actor(side,depth));

// Rounded hall-096 positions, mirrored to exercise both flanks.
for(const sign of [-1,1]){
  const side=sign*1.19,depth=1.64,foe=actor(sign*1.25,1.83);
  const flank=(...mobs)=>sample(side,depth,mobs);
  assert.equal(flank(),1);
  const faded=flank(foe);
  assert(faded>=.37&&faded<.5,'Read the goblin through the foreground spirit');
  assert.equal(flank(foe,foe),faded,'Several foes do not multiply the fade');
  assert.equal(sample(side,depth,[foe],false),1,'Solid cover blocks the sightline');
  assert.equal(flank({...foe,hp:0}),1,'Dead foes leave the flank intact');
  assert.equal(flank(actor(sign*.95,1.3)),1,'No fade when the foe is in front');
  assert.equal(flank(actor(-sign*1.25,1.83)),1,'Opposite flank unchanged');
  assert.equal(flank(actor(sign*3.75,5.49)),1,'Distant foes leave the flank intact');
  for(const move of [
    t=>actor(sign*(1.25+t),1.83), // Move out from behind the shield.
    t=>actor(sign*1.19*(1+t),1.64*(1+t)) // Pass the spirit and retreat.
  ]){
    let previous=flank(move(-.5));
    for(let i=-99;i<=400;i++){
      const value=flank(move(i/200));
      assert(Math.abs(value-previous)<.06,'Smooth change across overlap boundaries');
      previous=value;
    }
  }
}
console.log('Close foe visibility, ordinary flanks and smooth companion fade passed.');
