'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const n of [2,6,9,10])for(const coarse of [false,true]){
  test('Bones beyond reach preserve the shared rune on '+n+', touch='+coarse,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    for(let j=2;j<=n;j++){g.floor.lever=true;g.travel(j);}
    const {ix}=g.items.find(o=>['tooth','anvil','ritual'].includes(o.act));
    g.s.ix=ix;
    g.floor.visited.push(ix);
    for(const m of g.mobs)m.hp=0;
    g.cleanup();
    g.s.focus=1;
    const bones=g.area.props.find(o=>o.name==='Bones');
    const fire=g.area.props.find(o=>o.brazier&&o.x<bones.x);
    const p=g.p;
    Object.assign(p,{x:bones.x-.66,y:bones.y-2.4});
    frame(80);
    function aim(o,height){
      const dx=o.x-p.x,dy=p.y-o.y,d=Math.hypot(dx,dy);
      p.yaw=Math.atan2(dx,dy);
      p.pitch=Math.atan2(g.area.z+height-g.eyeZ,d);
      return d;
    }
    const distance=aim(bones,bones.h/2);
    assert(distance>2.4);
    frame(80);
    assert(Math.abs(g.sightAt(distance).height-g.area.z-bones.h/2)<1e-6);
    assert(g.world.clear(p,bones));
    assert(g.canReachProp(fire));
    assert.doesNotMatch(elements.prompt.innerHTML,/Draw one rune/);
    assert.match(elements.hint.textContent,/Move closer to examine the bones/);
    assert(!g.nearby());
    g.command('use');
    assert.equal(g.s.focus,1);
    assert(!g.floor.spentBraziers?.[ix]);
    p.pitch=0;
    assert.equal(g.nearby()?.act,'brazier');
    aim(bones,bones.h/2);
    g.s.combat={round:1};
    assert.equal(g.nearby()?.act,'brazier');
    g.s.combat=null;
    p.y+=.1;
    assert(aim(bones,bones.h/2)<2.4);
    assert.equal(g.nearby()?.act,'remains');
    p.y-=.1;
    aim(fire,1.2);
    assert.equal(g.nearby()?.act,'brazier');
    g.command('use');
    assert.equal(g.s.focus,2);
    assert(g.floor.spentBraziers[ix]);
  });
}
