'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const stamina of [10,21]){
  test('Affordable Block while Dodge is unavailable, stamina='+stamina+', touch='+coarse,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    g.tick=()=>{};
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const [orc]=g.mobs;
    Object.assign(orc,{x:g.p.x,y:g.p.y-2,mode:'chase',attack:'Sweep',wind:.4,duration:.58,aim:Math.PI});
    g.s.combat={round:1};
    g.p.stamina=stamina;
    const hint=()=>{frame(80);return elements.hint.innerHTML;};
    for(const yaw of [-.65,0,.65]){
      g.p.yaw=yaw;
      assert.equal(g.defenseHint(g.incoming()),'Block');
      assert.match(hint(),/Block/);
      assert.doesNotMatch(elements.hint.innerHTML,/Dodge|Step clear/);
    }
    orc.attack='Slam';
    assert.equal(hint(),'Step clear');
    orc.attack='Sweep';
    g.timers.swing=.5;
    assert.equal(hint(),'Step clear');
    g.timers.swing=0;
    orc.wind=0;
    g.p.yaw=0;
    assert.equal(hint(),'Step clear');
  });
}

for(const coarse of [false,true])test('A rear sweep never suggests holding Block, touch='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  g.tick=()=>{};
  g.mobs=[];
  g.spawn(0,['orc'],false);
  const [orc]=g.mobs;
  Object.assign(orc,{x:g.p.x,y:g.p.y+2,mode:'chase',attack:'Sweep',wind:.4,duration:.58,aim:0});
  g.s.combat={round:1};
  g.s.focus=0;
  g.p.stamina=22;
  frame(80);
  assert.equal(elements.hint.innerHTML,'Dodge');
  g.p.yaw=Math.PI;
  frame(80);
  assert.equal(elements.hint.innerHTML,'Block');
  orc.wind=0;
  frame(80);
  assert.match(elements.hint.innerHTML,/restore a rune/);
});
