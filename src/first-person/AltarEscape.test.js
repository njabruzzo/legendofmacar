'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const gap of [2,2.3])for(const coarse of [true,false]){
  test('Flare arrow avoids the solid tooth altar, gap='+gap+', touch='+coarse,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    for(let n=2;n<=6;n++){g.floor.lever=true;g.travel(n);}
    const lord=g.emberLord;
    g.s.ix=lord.ix;
    const altar=g.items.find(a=>a.act==='tooth');
    Object.assign(lord,{x:altar.x,y:altar.y+gap,hp:1});
    Object.assign(g.p,{x:altar.x,y:altar.y+.75,yaw:0});
    g.alert(lord.ix);
    g.kindle(lord);
    g.tick=()=>{};
    frame(80);
    const blocked=elements.hint.innerHTML;
    for(let i=0;i<30;i++)g.slide(g.p,0,-.1,.29,true);
    assert.ok(g.flareDanger);
    assert.match(blocked,/Leave ring or reach water/);
    assert.doesNotMatch(blocked,/↑/);
    Object.assign(g.p,{x:lord.x+1,y:lord.y,yaw:Math.PI/2});
    frame(80);
    assert.match(elements.hint.innerHTML,/↑ Leave ring/);
  });
}
