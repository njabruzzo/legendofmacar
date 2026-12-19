'use strict';
const assert=require('node:assert/strict');
require('./SkinSpider');
require('./Creatures');
const {draw,clips}=MacarCreatures;
const size=3.4;
const small={x:0,y:0,key:'spider',size:size*clips.spiderQueen.height/clips.spider.height};
const base=draw(small,0,0,false,0).data.slice();
for(const yaw of [0,Math.PI/2,2.2,Math.PI]){
  const m={key:'spiderQueen',size,x:1,y:2,duration:.52,strikeDistance:2.2};
  const data=draw(m,0,0,false,yaw).data;
  const half=(data.length-base.length)/16;
  assert.equal(half,51*3,'51 triangles per side, no extra material batch');
  const point=i=>data.subarray(base.length+i*8,base.length+i*8+3);
  const span=(i,j)=>Math.hypot(...point(i).map((n,k)=>n-point(j)[k]));
  const hook=span(0,13);
  function pose(phase,quiet=false){
    m.wind=m.duration*(1-phase);
    m.recovery=phase===1?.46:0;
    assert.equal(draw(m,0,0,quiet,yaw).data,data);
    assert(data.every(Number.isFinite));
    assert(Math.abs(span(0,13)-hook)<.003,'Fang rotates without stretching');
    // Eye contact stays on the original mesh, independent of the bite.
    const spider={...m,key:small.key,size:small.size};
    draw(spider,0,0,quiet,yaw);
    for(const k of ['x','y','z'])assert(Math.abs(m.muzzle[k]-spider.muzzle[k])<1e-5);
    return span(13,half+14);
  }
  const closed=pose(0);
  assert(closed>0&&closed<.06);
  assert(pose(.6)>closed+.5,'Open during anticipation');
  assert(Math.abs(pose(1)-closed)<.003,'Snap shut at impact');
  assert(Math.abs(pose(.6,true)-closed)<.003,'Rest pose in reduced motion');
  m.casting=true;
  assert(Math.abs(pose(.6)-closed)<.003,'No bite on a cast');
}
assert.deepEqual(draw(small,0,0,false,0).data,base,'Brood keeps original Spider rig and colours');

// Follow a live approach instead of reusing strikeDistance from the windup.
// Project all added fang and crest vertices at the maximum vertical scale.
for(const yaw of [0,Math.PI/2]){
  const sn=Math.sin(yaw),cs=Math.cos(yaw);
  for(const d of [.61,.85,1.7,2.25,2.52,3.2,4]){
    const m={key:'spiderQueen',size,x:1,y:2,duration:.52,strikeDistance:2.52};
    const pose=(time=0,range=d)=>draw(m,.015,time,false,yaw,range);
    for(let i=0;i<=20;i++){
      m.wind=i<10?m.duration*(1-i/10):0;
      m.recovery=i<10?0:.46*(2-i/10);
      const {data}=pose();
      for(const pitch of [0,Math.atan2(size*(.31+.1*Math.min(1,(4.5-d)/4))-1.46,d)]){
        const c=Math.cos(pitch),s=Math.sin(pitch);
        for(let j=base.length;j<data.length;j+=8){
          const depth=d-(data[j]-m.x)*sn+(data[j+1]-m.y)*cs;
          const h=data[j+2]-1.46;
          const screen=.5-.87*(h*c-depth*s)/(depth*c+h*s);
          assert(depth>.09&&screen>.05&&screen<.95,'Hooks and crest visible during pounce');
        }
      }
    }
    const idle={...m.muzzle},standing={...pose().stance};
    m.fallenAt=0;
    assert.deepEqual(pose().stance,standing);
    assert.deepEqual(m.muzzle,idle,'Fall starts at the same head position');
    const falling=pose(.5).stance;
    if(d<2.8)assert(Math.hypot(falling.x-m.x,falling.y-m.y)<Math.hypot(standing.x-m.x,standing.y-m.y));
    const corpse=pose(2);
    assert(corpse.settled);
    assert.deepEqual(corpse.stance,{x:m.x,y:m.y},'Settled shadow follows the body');
    assert.deepEqual(pose(3,.65).data,draw({...m},.015,3,false,yaw,6).data);
  }
}

// The queen's scaled somersault stays near the floor, and her crest no
// longer sinks under the stone as she comes to rest on her back.
const fallen={key:'spiderQueen',size,x:0,y:0,fallenAt:0};
for(let frame=0;frame<=32;frame++){
  const {data}=draw(fallen,1.3,frame/30,false,0,.65);
  let floor=Infinity;
  for(let i=2;i<data.length;i+=8)floor=Math.min(floor,data[i]);
  assert(floor>=1.299&&floor<=1.421);
}

// The idle stride puts mirrored legs at different heights. Every leg
// needs a bronze knee and a cool shin, with red reserved for damage.
{
  const skin=MacarSkins.Spider;
  const bones=Buffer.from(skin.joints,'base64'),faces=Buffer.from(skin.faces,'base64');
  for(const wind of [0,.23]){
    const queen={key:'spiderQueen',size,x:0,y:0,wind,duration:.52,strikeDistance:2.2};
    const {data}=draw(queen,0,0,false,0);
    const bronze=new Set(),plum=new Set();
    for(let i=0;i<faces.length;i+=8){
      for(let k=0;k<3;k++){
        const joint=bones[4*faces.readUInt16LE(i+2*k)];
        if(joint>=24)continue;
        const leg=Math.floor(joint/3),p=i*3+k*8;
        const red=data[p+5],green=data[p+6],blue=data[p+7];
        assert(red<3*green,'Idle leg reads as a hit');
        if(red>2*blue)bronze.add(leg);
        if(blue>red)plum.add(leg);
      }
    }
    assert.equal(bronze.size,8);
    assert.equal(plum.size,8);
  }
}
