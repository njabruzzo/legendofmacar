'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const start=source.indexOf('for(const body of g.kinRemains');
const end=source.indexOf('for(const a of g.items)',start);
assert(start>=0&&end>start,'Fallen body render pass');
const render=new Function('g','visible','shadow','miniature','pose',source.slice(start,end));
const bodies=['pordoom','fendur','orbo','talpor'].map((art,i)=>({art,origin:i+1,z:0,yaw:0,fallenAt:-2}));
for(let mask=0;mask<16;mask++){
  const g={s:{party:[{up:true},...bodies.map((b,i)=>({up:!!(mask&(1<<i))}))]},kinRemains:bodies};
  const expected=bodies.filter(b=>!g.s.party[b.origin].up).map(b=>b.art);
  for(const modeled of [true,false]){
    const shadows=[],meshes=[],painted=[];
    render(g,()=>true,b=>shadows.push(b.art),b=>{meshes.push(b.art);return modeled;},b=>painted.push(b.art));
    assert.deepEqual(shadows,expected,'Only unawakened bodies cast grounded shadows');
    assert.deepEqual(meshes,expected,'Never draw a second physical body for a recruited spirit');
    assert.deepEqual(painted,modeled?[]:expected,'Painted fallback uses the same recruitment state');
    assert.equal(g.kinRemains.length,4,'Retain fixed revival source records');
  }
}
console.log('All 16 saved recruitment states hide awakened bodies in both render paths.');
