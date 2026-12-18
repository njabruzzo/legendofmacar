'use strict';
const assert=require('node:assert/strict');
const view=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const start=view.indexOf('    const mark=g.galleryStrike||g.galleryImpact;');
const effect=view.slice(start,view.indexOf('    if(!quiet)',start));
const draw=new Function('g','source','quad','card','light','cs','sn','t',effect);
const source={floorAt:x=>x*.08,cell:()=>({roof:5}),clear:()=>true};
const mark={x:4,y:9,radius:1.6,duration:1.6,remaining:.82};
for(const angle of [0,.4,Math.PI]){
  const render=g=>{
    const faces=[];
    draw(g,source,(key,...args)=>{if(key==='plain')faces.push(args.slice(0,4));},
      ()=>{},()=>{},Math.cos(angle),Math.sin(angle),.14);
    return faces.flat();
  };
  assert.equal(render({}).length,0);
  const ring=render({galleryStrike:mark});
  assert(ring.length>0);
  for(const [x,y,z] of ring){
    const r=Math.hypot(x-mark.x,y-mark.y);
    assert(r<=mark.radius+1e-6&&r>mark.radius-.05,'Warning tracks damage radius');
    assert(z>source.floorAt(x,y)&&z<source.floorAt(x,y)+.10,'Follows ramp');
  }
  const arc=render({galleryImpact:mark});
  const floor=source.floorAt(mark.x,mark.y);
  assert(arc.some(([x,y,z])=>z===floor+5),'Bolt reaches ceiling');
  const bottom=arc.filter(([x,y,z])=>z===floor);
  assert.equal(bottom.length,2);
  assert(Math.hypot(bottom[0][0]+bottom[1][0]-2*mark.x,bottom[0][1]+bottom[1][1]-2*mark.y)<1e-7);
}
