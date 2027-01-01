'use strict';
const assert=require('node:assert/strict');
require('./SkinSpider');
require('./Creatures');
const {draw}=MacarCreatures;

for(const yaw of [0,Math.PI/2,2.2]){
  const queen={key:'spiderQueen',size:3.4,x:1,y:2,duration:.52,strikeDistance:2.2};
  function pose(quiet,distance){
    const batch=draw(queen,0,0,quiet,yaw,distance);
    const {data,fangs}=batch;
    assert.equal(fangs.length,2);
    assert.notDeepEqual(fangs[0],fangs[1]);
    for(const {x,y,z} of fangs){
      const index=data.findIndex((v,i)=>i%8===0&&v===x&&data[i+1]===y&&data[i+2]===z);
      assert(index>=0,'Warning stays on a skinned vertex');
      assert(z<queen.muzzle.z,'Warning below the eyes');
    }
    return batch;
  }
  const batch=pose(true,2.2);
  const {revision,fangs}=batch;
  const idle=fangs.map(p=>({...p}));
  queen.wind=.26;
  assert.equal(pose(true,2.2),batch);
  assert.equal(batch.revision,revision,'Quiet warning reuses the idle mesh');
  assert.deepEqual(fangs,idle);
  assert.equal(pose(true,.85).fangs,fangs);
  assert.notDeepEqual(fangs,idle,'Closing distance updates cached positions');
  assert.equal(pose(false,2.2).fangs,fangs);
  assert.notDeepEqual(fangs,idle,'Warning follows the open bite');
  assert(!JSON.stringify(queen).includes('fangs'));
}
assert.equal(draw({key:'spider',size:1,x:0,y:0},0,0,false,0).fangs,undefined);

// On short touch screens, keep the quiet warning still and above the action bar.
{
  const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
  const warn=new Function('m','modeled','quiet','w','h','g','$','fangLight','size','wind',
    source.slice(source.indexOf('function animal(m,z)'),source.indexOf('const rigged='))+
    source.slice(source.indexOf('if(m.wind&&!m.casting&&modeled?.fangs)'),source.indexOf('if(m.stagger&&!paintedGiant)')));
  for(const d of [.85,2.2,2.52,3.019]){
    const m={key:'spiderQueen',size:3.4,x:0,y:-d,attack:'Pounce',duration:.52};
    const batch=draw(m,.015,0,true,Math.PI,d,Math.PI),{revision}=batch;
    function warning(wind,w=480,quiet=true){
      m.wind=(1-wind)*m.duration;
      const lights=[];
      warn(m,batch,quiet,w,270,{},()=>({classList:{contains:()=>true}}),
        (at,size,charge)=>lights.push({...at,charge}),m.size,wind);
      return lights;
    }
    const lights=warning(.1);
    assert.equal(lights.length,2);
    assert.deepEqual(warning(.9),lights);
    for(const {x,y,z} of lights){
      assert(135+223.2*(z-1.46)/y<184,'quiet warning clears enlarged actions');
      assert(batch.data.some((v,i)=>i%8===0&&v===x&&batch.data[i+1]===y&&batch.data[i+2]===z));
    }
    const original=batch.fangs.map(at=>({...at,charge:.1}));
    assert.deepEqual(warning(.1,640),original);
    assert.deepEqual(warning(.1,480,false),original);
    assert.equal(draw(m,.015,.5,true,Math.PI,d,Math.PI).revision,revision);
    m.casting=true;
    assert.deepEqual(warning(.1),[]);
  }
}
