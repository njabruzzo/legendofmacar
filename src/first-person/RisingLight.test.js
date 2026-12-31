'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
function section(first,last){
  const i=source.indexOf(first),j=source.indexOf(last,i);
  assert(i>=0&&j>i);
  return source.slice(i,j);
}
const build=new Function('quiet','t','card',[
  section('function spiritHeight(','function render('),
  section('function fallenLight(','const figures=[]'),
].join('\n')+`
  const clamp=x=>Math.min(1,Math.max(0,x)),p={x:0,y:0},cs=1,sn=0,dist=()=>3,spiritFade=()=>1,
    miniature=()=>true,swingArc=()=>{},lamps=[],light=()=>{},visible=()=>true;
  return g=>{${section('function spirit(a,actor','for(const scout of g.company)')}
    if(!g.revivals.length)spirit(g.scout,g.scout,g.scout.z);
  }`);
const brothers=['pordoom','fendur','orbo','talpor'];
function sample(art,progress,quiet=false,joined=false){
  const cards=[],actor={art,burialYaw:1.95,x:0,y:-3,z:2,size:1.54,phase:(brothers.indexOf(art)+1)*.9};
  const time=1.4*progress,ghost={...actor,phase:undefined,risingAt:0,riseDuration:1.4};
  build(quiet,time,(key,a,...args)=>cards.push([key,a.x,a.y,...args]))({
    s:{},scout:actor,company:[actor],time,revivals:joined?[]:[ghost]
  });
  return cards;
}
for(const art of brothers){
  test(art+' · rising light stays low until the spirit stands',()=>{
    for(const progress of [0,.11/1.4,.22/1.4,.25,.5,.75,1]){
      const cards=sample(art,progress),rise=progress**2*(3-2*progress);
      if(progress<.22/1.4){
        const strength=progress===0?1:.5;
        assert.equal(cards.length,12);
        const [pool,spark]=cards.splice(0,2);
        assert.deepEqual(pool.slice(0,6),['aura',0,-2.25,2.035,.24,.86]);
        assert.deepEqual(spark.slice(0,6),['aura',0,-2.25,2.14,.15,.22]);
        assert.ok(Math.abs(pool[6]-(.35+.18*3/3.3)*strength)<1e-10);
        assert.ok(Math.abs(spark[6]-(.8+.4*3/3.3+.12*Math.sin(1.4*progress*2.6))*strength)<1e-10);
      }
      assert.equal(cards.length,10);
      const foot=cards[0],halo=cards.at(-1),z=foot[3]+.19;
      if(!progress){
        assert.ok(foot[4]<.44&&halo[4]<.8,'Both auras start close to the fallen body');
      }
      for(const [i,mote] of cards.slice(1,-1).entries()){
        const u=(i*.313+1.4*progress*.39+(brothers.indexOf(art)+1)*.9)%1;
        assert.ok(Math.abs(mote[3]-z-1.54*(.2+.8*rise)*u)<1e-10,'Motes follow the rising pose');
      }
      assert.deepEqual(sample(art,progress,true),sample(art,progress,true,true));
    }
    const settled=sample(art,1);
    assert.deepEqual(settled,sample(art,1,false,true));
    assert.deepEqual(settled[0].slice(4),[.44,1.54,.85,.08]);
    assert.deepEqual(settled.at(-1).slice(4),[2,1.9,.69,-.28]);
  });
}
