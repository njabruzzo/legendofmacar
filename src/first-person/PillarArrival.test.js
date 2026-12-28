'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const floor of [5,8])for(const coarse of [false,true]){
  test('Floor '+floor+' · aim down at the arrival pillar before reaching it, touch='+coarse,async()=>{
    const {game:g,frame,listeners,elements:{prompt,modal}}=await boot({coarse});
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    const p=g.p,pillar=g.area.props.find(o=>o.name==='Column_Broken');
    const seal=g.items.find(o=>o.ix===0&&o.act==='panel');
    const bearing=o=>Math.atan2(o.x-p.x,p.y-o.y);
    function aim(o,pitch,offset=0){
      p.yaw=bearing(o)+offset;
      p.pitch=pitch;
      frame(100);
    }
    const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    function use(){
      if(!coarse){
        listeners.keydown({key:'e',preventDefault(){}});
        listeners.keyup({key:'e'});
      }else if(prompt.innerHTML.includes('data-cmd="use"'))click('use');
      frame(100);
    }
    Object.assign(p,{x:10.9,y:47.9});
    aim(pillar,-.32);
    assert(g.world.free(p.x,p.y,.33)&&g.world.clear(g.area,p,.33));
    assert(Math.cos(bearing(seal)-p.yaw)<0);
    assert(g.aimedDistantProp(pillar)&&g.sightsStone(pillar,0,0,pillar.h));
    const xp=g.s.xp;
    use();
    assert.equal(g.s.xp,xp);
    assert(!g.floor.open[0]&&!modal.open);
    assert.equal(g.nearby(),null);
    assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);

    aim(pillar,0);
    assert.equal(g.nearby(),seal);
    aim(pillar,-.32,.3);
    assert.equal(g.nearby(),seal);
    p.y=47.7;
    aim(pillar,-.32);
    assert(g.world.free(p.x,p.y,.33)&&g.canReachProp(pillar));
    assert.match(prompt.innerHTML,/Sound the pillar/);
    use();
    assert(modal.open&&g.fx.stone?.pillar);
    assert(!g.floor.open[0]);
    click('close');
    p.y=47.9;
    aim(seal,-.32);
    assert.match(prompt.innerHTML,/Press the glowing seal/);
    use();
    assert(g.floor.open[0]);
    assert.equal(g.s.xp,xp+120);
  });
}
