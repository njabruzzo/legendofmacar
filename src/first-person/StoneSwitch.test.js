'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const firstPillar of [true,false]){
  test('West Cut stale Use refreshes '+(firstPillar?'pillar to crystal':'crystal to pillar')+', touch='+coarse,async()=>{
    const {game:g,listeners:l,frame,elements,document}=await boot({coarse});
    g.s.ix=2;
    assert.equal(g.room.name,'West Cut');
    Object.assign(g.p,{x:11.8,y:30.4,pitch:0});
    assert(g.world.free(g.p.x,g.p.y,.29));
    const pillar=g.area.props.find(o=>o.name==='Column_Broken');
    const crystal=g.area.crystals[0];
    const face=o=>{g.p.yaw=Math.atan2(o.x-g.p.x,g.p.y-o.y);};
    const first=firstPillar?'Sound the pillar':'Sound the stone';
    const second=firstPillar?'Sound the stone':'Sound the pillar';
    face(firstPillar?pillar:crystal);
    g.refresh();
    frame(100);
    assert.equal(g.nearby()?.label,first);
    assert(elements.prompt.innerHTML.includes(first),elements.prompt.innerHTML);
    let pointerId=1;
    const use=()=>{
      if(!coarse){
        l.keydown({key:'e',preventDefault(){}});
        l.keyup({key:'e'});
        return;
      }
      const button={dataset:{cmd:'use'}};
      const target={closest:()=>button};
      document.elementFromPoint=()=>target;
      for(const type of ['pointerdown','pointerup'])l[type]({type,pointerType:'touch',isPrimary:true,
        pointerId,button:0,buttons:type==='pointerdown'?1:0,clientX:210,clientY:120,target});
      pointerId++;
    };
    face(firstPillar?crystal:pillar);
    assert.equal(g.nearby()?.label,second);
    assert(elements.prompt.innerHTML.includes(first));
    use();
    assert(!elements.modal.open,'stale Use must only refresh');
    assert(!g.fx.stone);
    assert(elements.prompt.innerHTML.includes(second),elements.prompt.innerHTML);
    use();
    assert(elements.modal.open);
    assert.equal(!!g.fx.stone.pillar,!firstPillar);
    assert.match(elements.modal.innerHTML,firstPillar?/Crystal trail/:/Broken pillar/);
  });
}
