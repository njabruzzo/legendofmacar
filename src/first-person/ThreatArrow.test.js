'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Incoming Slam arrow follows all eight bearings, touch='+coarse,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    g.mobs=[];
    g.spawn(0,['firegiant'],false);
    Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-1.8,mode:'chase',cd:0,yaw:Math.PI});
    g.s.combat={round:0};
    frame(70);
    const bearings=['Ahead','Front right','Right','Rear right','Behind','Rear left','Left','Front left'];
    for(const [sector,label] of bearings.entries()){
      g.p.yaw=-sector*Math.PI/4;
      frame(70);
      const threat=g.incoming();
      assert.equal(threat.sector,sector);
      const warning=elements.focus.innerHTML.match(/<div class="warn">.*?<\/div>/)?.[0];
      assert.ok(warning,label);
      assert.match(warning,/<span aria-hidden="true"><svg [^>]*focusable="false"[^>]*viewBox="0 0 16 16"[^>]*><path [^>]*d="[^"]+"/);
      assert.ok(warning.includes('transform="rotate('+sector*45+' 8 8)"'),label);
      const defense=sector===0||sector===1||sector===7?'Parry or dodge':'Dodge';
      assert.ok(warning.includes(label+' · Slam · '+defense),label);
      assert.ok(warning.includes('width:'+Math.round(threat.progress*100)+'%'),label);
    }
  });
}
