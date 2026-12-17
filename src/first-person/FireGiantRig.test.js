'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const start=source.indexOf('const rigged=');
const code=source.slice(start,source.indexOf('for(const m of g.corpses',start));
const load=new Function('quad','p','style','renderer',code+';return {fighter,rigged}');
const actor={art:'giant',key:'firegiant',x:0,y:0,size:2.6,yaw:0,attack:'Slam'};
let samples=0;
for(const soft of [false,true]){
  for(const style of ['Prototype','Hybrid','Painted'])
    assert.equal(load(()=>{},{},style,{soft}).rigged(actor),style==='Prototype','Keep other render modes unchanged');
  function capture(m,fall=0,wind=0,strike=0,gait=0,lateral=0,distance=3){
    const mesh=[],colors=new Set(),eyes=[],blade=[],arms=[],guard=[],boots=[],belt=[];
    const api=load((key,a,b,c,d,color)=>{
      const tone=color.join(',');
      mesh.push(a,b,c,d);
      colors.add(tone);
      if(tone==='1.7,1.21,0.42')eyes.push(a,b,c,d);
      if(tone==='1.18,0.69,0.43')blade.push(a,b,c,d);
      if(tone==='1.02,0.64,0.29')guard.push(a,b,c,d);
      // End-cap centers recover actual joints independently of mesh density.
      if(a===d){
        const height=(a[2]-1.2)/(.88*m.size);
        if(key==='iron'&&height<.065)boots.push(a);
        if(key==='cloth'&&height>.29)belt.push(a);
        if(tone==='0.76,0.35,0.21'&&height+.018*wind+.071*strike<.70)arms.push(a,b,c,d);
      }
    },{x:0,y:-distance},'Prototype',{soft});
    api.fighter(m,1.2,fall,wind,strike,0,gait,lateral);
    return {mesh,colors,eyes,blade,arms,guard,boots,belt,faces:mesh.length/4};
  }
  const idle=capture(actor);
  assert(idle.colors.has('1.55,0.46,0.08'),'Distinct flame beard');
  assert(idle.colors.has('0.95,0.62,0.23'),'Gilded shoulder armor');
  assert(idle.faces<=(soft?700:950),'Bound procedural mesh cost');
  assert.notDeepEqual(capture(actor,0,.9).mesh,idle.mesh,'Windup changes geometry');
  assert.notDeepEqual(capture(actor,0,0,.9).mesh,idle.mesh,'Strike changes geometry');
  assert.notDeepEqual(capture(actor,0,0,0,.06,.04).mesh,idle.mesh,'Stride changes geometry');
  const H=actor.size*.88;
  for(const yaw of [0,.9,Math.PI,4.7])for(const [wind,strike] of [[0,0],[1,0],[0,1]]){
    const {eyes}=capture({...actor,yaw},0,wind,strike);
    assert.equal(eyes.length,8,'Two glowing eye quads');
    for(const [x,y,z] of eyes){
      const forward=(x*Math.sin(yaw)-y*Math.cos(yaw))/H;
      assert(forward>-.10*wind+.14*strike+.105,'Eyes stay in front of the animated head');
      const eyeHeight=(z-1.2)/H+.018*wind+.071*strike;
      assert(eyeHeight>.89&&eyeHeight<.92,'Eyes stay below the hairline');
    }
  }
  assert(idle.colors.has('0.31,0.11,0.067'),'Fingers curl around the grip');
  // Last gold end cap is the guard face. The final steel quad ends at the point.
  for(const yaw of [0,.8,3.7])for(const distance of [1.8,3,5])for(let i=0;i<=10;i++){
    const strike=i/10;
    const {blade,guard}=capture({...actor,yaw},0,1-strike,strike,0,0,distance);
    assert(guard.length>=4&&blade.length,'Sword has guard and blade');
    const center=[0,1,2].map(axis=>guard.slice(-4).reduce((sum,p)=>sum+p[axis]/4,0));
    const delta=blade.at(-1).map((coordinate,k)=>coordinate-center[k]);
    assert(Math.abs(Math.hypot(...delta)-.472*H)<1e-8,'Fixed guard-to-tip length while swinging');
    if(i===0)assert(delta[2]>.3*H,'Blade rises during windup');
    if(i===10)assert(delta[2]<-.15*H,'Slam finishes with the blade pointed down');
  }
  assert(idle.boots.length&&idle.belt.length,'Boot and waist anchors');
  for(let i=0;i<=10;i++){
    const swing=capture(actor,0,1-i/10,i/10,.067,-.056);
    assert.deepEqual(swing.boots,idle.boots,'Slam plants the boots even with residual walk motion');
  }
  const windup=capture(actor,0,1),impact=capture(actor,0,0,1);
  assert(windup.belt[0][0]>.03*H&&impact.belt[0][0]<-.03*H,'Weight crosses the hips');
  assert(windup.belt[0][2]-impact.belt[0][2]>.05*H,'Knees absorb the slam');
  const near=capture(actor,0,0,1,0,0,1.8),far=capture(actor,0,0,1,0,0,5);
  assert(near.arms.length&&near.arms.every(([x])=>Math.abs(x)>.05*H),'Forearms stay on opposite sides of the chest during a slam');
  const reach=pose=>Math.max(...pose.blade.map(([,y])=>-y));
  assert(reach(near)<1.8&&reach(far)>1.8,'Blade pulls in for a close-range slam');
  // A deployed giant is taller than the generic test actor. Its longest
  // forward excursion comes before impact, while the blade is horizontal.
  for(const size of [3.1,3.4])for(const distance of [1.5,1.8,2.1])for(let i=0;i<=20;i++){
    const t=i/20;
    const pose=capture({...actor,size},0,.9*(1-t),t,0,0,distance);
    assert(reach(pose)<distance-.2,'The blade stays short of the camera throughout the close swing');
  }
  for(const yaw of [0,.9,Math.PI,4.7])for(const size of [1.8,2.6,3.4])for(let i=0;i<=64;i++){
    const {mesh}=capture({...actor,yaw,size,fallenAt:1},Math.PI/2*i/64);
    let low=Infinity;for(const p of mesh){assert(p.every(Number.isFinite));low=Math.min(low,p[2]);}
    assert(low>=1.2-1e-8&&low<=1.2+.006*size,'Grounded fire giant collapse '+i);
    samples++;
  }
}
console.log('Fire giant Prototype: '+samples+' grounded poses, motion, art cues and style isolation passed.');
