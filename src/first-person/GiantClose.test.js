'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const start=source.indexOf('function fighter(');
const load=new Function('quad','p','renderer',source.slice(start,source.indexOf('for(const m of g.corpses',start))+';return fighter');
const actor={art:'giant',key:'firegiant',size:3.1,x:0,y:0,yaw:0,attack:'Slam'};

// Floor 9. The first Slam starts at 2.195 units when guarding in place.
// Stepping forward under guard brings Macar to 1.692 during windup.
for(const soft of [true,false])for(const distance of [1.692,1.8,1.95,2.05,2.195]){
  const eyes=[],blade=[],boots=[];
  const fighter=load((key,a,b,c,d,color)=>{
    const tone=color.join(',');
    if(tone==='1.7,1.21,0.42')eyes.push(a,b,c,d);
    if(tone==='1.18,0.69,0.43')blade.push(a,b,c,d);
    if(key==='iron'&&a===d&&a[2]<.20)boots.push(a);
  },{x:0,y:-distance},{soft});
  let planted;
  for(let i=0;i<=46;i++){
    eyes.length=blade.length=boots.length=0;
    const t=i/46,release=Math.max(0,(t-.64)/.36),strike=release*release*(3-2*release);
    fighter(actor,.018,0,Math.sin(t*Math.PI/2)*(1-strike),strike);
    assert.equal(eyes.length,8);
    assert(boots.length&&blade.length);
    planted??=boots.slice();
    assert.deepEqual(boots,planted,'Slam keeps both boots planted');

    // Level and locked views. Combine the tightest landscape limits on each axis.
    for(const pitch of [0,Math.atan2(actor.size*.56-1.46,distance)]){
      const sn=Math.sin(pitch),cs=Math.cos(pitch);
      const visible=([x,y,z])=>{
        const depth=(distance+y)*cs+(z-1.46)*sn;
        const up=(z-1.46)*cs-(distance+y)*sn;
        return depth>.1&&Math.abs(up)*1.74<.94*depth&&Math.abs(x)*.93<depth;
      };
      assert(eyes.every(visible),'Both eyes fit with headroom throughout the Slam at '+distance);
      if(i===46)assert(blade.every(visible),'Blade fits through to the point on impact at '+distance);
    }
  }
}
console.log('Close Fire Giant projection and foot anchors passed.');
