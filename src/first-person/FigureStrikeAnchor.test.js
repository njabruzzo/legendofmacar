'use strict';
const assert=require('node:assert/strict');
require('./Figures');
const {catalog,sculpt,draw,contact}=globalThis.MacarFigures;
const sections={goblin:[90,11,87],orc:[76,352,105],duergar:[94.5,357,134]};
for(const [art,[x,y,d]] of Object.entries(sections)){
  const [, ,root,top,sole]=catalog[art],scale=1/(sole-top);
  const expected=[(x-root)*scale,d*scale,(sole-y)*scale];
  for(const low of [false,true]){
    const mesh=sculpt(art,low);
    assert.deepEqual(mesh.contact,expected,art+' blade section');
    // The authored point lies on an actual weapon vertex, not mid-air.
    assert(mesh.bones.some((bone,i)=>bone===2&&expected.every((v,j)=>Math.abs(v-mesh.vertices[i*6+j])<1e-6)),art+' blade surface');
    for(const yaw of [0,.8,2.7,-.85]){
      for(const quiet of [false,true]){
        const a={art,x:2,y:3,size:1.8,recovery:.46};
        draw(a,.5,2,quiet,yaw,low);
        const hit=contact(a);
        assert(hit&&Object.values(hit).every(Number.isFinite),art+' finite strike anchor');
        a.x+=1.25;a.y-=.5;
        draw(a,.5,2,quiet,yaw,low);
        const moved=contact(a);
        assert(Math.abs(moved.x-hit.x-1.25)<1e-6&&Math.abs(moved.y-hit.y+.5)<1e-6&&Math.abs(moved.z-hit.z)<1e-6,art+' world-space contact');
        a.recovery=0;draw(a,.5,3,quiet,yaw,low);
        assert.equal(contact(a),undefined,art+' no stale strike anchor');
      }
    }
  }
}

// A standing player at melee range should see the goblin's parry flash.
// Match the widest vertical projection factor used by View at level pitch.
for(const low of [false,true]){
  const goblin={art:'goblin',size:1.48,x:0,y:-1.5,phase:1.2,attack:'Sweep',outcome:'parry',recovery:.46};
  draw(goblin,0,2,false,Math.PI,low);
  const hit=contact(goblin);
  const depth=-hit.y;
  const screenY=.5+1.74*(1.46-hit.z)/(2*depth);
  assert(depth>0&&screenY>0&&screenY<1,'Close goblin parry stays in view');
}
