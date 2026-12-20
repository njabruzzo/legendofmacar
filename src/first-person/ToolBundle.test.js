'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
global.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
const book=require('../campaign/maps/campaign-levels.json');
const g=new MacarWorld.Expedition(book,null,()=>.6);

const ctx={createImageData:()=>({data:[]}),putImageData(){},drawImage(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
  fillRect(){},createRadialGradient(){return {addColorStop(){}};}};
const el={clientWidth:320,clientHeight:180,style:{},getContext:type=>type==='2d'?ctx:null};
let groups;
const env={
  MacarWorld,MacarStone,MacarModels,
  MacarMaul:{pose:require('./Maul').pose,draw(){}},
  document:{getElementById:()=>el,createElement:()=>el},
  MacarSoftware:()=>({soft:true,reset(){},draw(cam,stat,dynamic){groups=dynamic;}})
};
require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('./View'),'utf8'),env);
env.MacarView.prepare();
for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
g.s.ix=7;
const tools=g.area.tools;
Object.assign(g.p,{x:1.68,y:30.9,pitch:-.65});
g.p.yaw=MacarWorld.bearing(g.p,tools);

// Inspect only this room's bundle. An adjacent room can share the same texture.
function bundle(game){
  env.MacarView.render(game,true,'Painted');
  const data=groups.find(b=>b.key==='rubble')?.data||[];
  for(let i=0;i<data.length;i+=48){
    const x=(data[i]+data[i+8])/2,y=(data[i+1]+data[i+9])/2;
    if(Math.hypot(x-tools.x,y-tools.y)<.001)return data.slice(i,i+48);
  }
}
const quad=bundle(g);
assert(quad);
assert(Math.abs(quad[18]-quad[2]-1)<.001);
assert.deepEqual([...quad.slice(5,8)],[1,1,1]);
assert.equal(g.nearby()?.act,'tools');
g.command('use');
assert(g.floor.searched.includes(7));
assert.equal(bundle(g),undefined);
assert.equal(bundle(new MacarWorld.Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.6)),undefined);
